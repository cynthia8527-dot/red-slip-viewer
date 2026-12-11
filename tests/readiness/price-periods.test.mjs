import test from 'node:test';import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';import {existsSync,readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';import {createServer} from 'node:http';
import {resolve,sep,extname} from 'node:path';import {createRequire} from 'node:module';
import {chromium} from 'playwright-core';import {rebuild} from '../rebuild/replay.mjs';
import {selectCurrentPrices} from '../../data/pricing.js';

test('synthetic price replacement preserves exact old/new price-date tuples and both employee history rows',async()=>{
 const db=await rebuild(),uid=randomUUID(),root=resolve(import.meta.dirname,'../..');let browser,server;
 const report={suite:'synthetic price periods and original employee history',platform:'PGlite PostgreSQL with synthetic Auth/REST adapter',remote_requests:0,hosted_or_production_connections:0,company_or_home_computer_used:false,cases:[]};
 const tableRows=async(table)=> (await db.query('select to_jsonb(t) record from public.'+table+' t')).rows.map(r=>r.record);
 try{
  await db.exec(await readFile(resolve(root,'agent/scoped/access.sql'),'utf8'));
  await db.query('insert into auth.users(id,email)values($1,$2)',[uid,'price-periods@example.invalid']);
  await db.query("insert into private.factory_agent_access values($1,true,ARRAY['price.replace'],'synthetic price-periods only')",[uid]);
  const fixtures=[
   {label:'month boundary',old_price:70,new_price:71,old_start:'2026-11-15',new_start:'2026-12-01',old_stop:'2026-11-30'},
   {label:'leap day',old_price:80,new_price:82,old_start:'2024-02-01',new_start:'2024-03-01',old_stop:'2024-02-29'},
   {label:'year boundary',old_price:90,new_price:93,old_start:'2026-11-01',new_start:'2027-01-01',old_stop:'2026-12-31'},
  ];
  let main;
  for(const f of fixtures){
   const vendor=randomUUID(),product=randomUUID(),oldId=randomUUID();
   await db.query('insert into public.vendors(id,short_name)values($1,$2)',[vendor,'PRICE_PERIOD_'+f.label]);
   await db.query('insert into public.products(id,name)values($1,$2)',[product,'PRICE_PERIOD_ITEM_'+f.label]);
   await db.query('insert into public.vendor_prices(id,vendor_id,vendor_name,product_id,unit_price,unit,effective_date)values($1,$2,$3,$4,$5,$6,$7)',[oldId,vendor,'PRICE_PERIOD_'+f.label,product,f.old_price,'kg',f.old_start]);
   const before=(await db.query('select to_jsonb(p) record from public.vendor_prices p where id=$1',[oldId])).rows[0].record;
   const operation={action:'price.replace',id:oldId,expected_updated_at:before.updated_at,request_id:randomUUID(),data:{unit_price:f.new_price,effective_date:f.new_start}};
   await db.exec('begin;set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[uid]);
   let replacement;
   try{replacement=(await db.query('select public.factory_agent_execute($1::jsonb) result',[JSON.stringify(operation)])).rows[0].result.record;await db.exec('commit');}catch(e){await db.exec('rollback');throw e;}
   const rows=(await tableRows('vendor_prices')).filter(p=>p.vendor_id===vendor).sort((a,b)=>a.effective_date.localeCompare(b.effective_date));
   const actual=rows.map(p=>({id:p.id,unit_price:Number(p.unit_price),unit:p.unit,effective_date:p.effective_date,end_date:p.end_date}));
   assert.equal(actual.length,2);assert.equal(actual[0].id,oldId);assert.equal(actual[1].id,replacement.id);assert.notEqual(oldId,replacement.id);
   assert.deepEqual(actual[0],{id:oldId,unit_price:f.old_price,unit:'kg',effective_date:f.old_start,end_date:f.old_stop});
   assert.deepEqual(actual[1],{id:replacement.id,unit_price:f.new_price,unit:'kg',effective_date:f.new_start,end_date:null});
   assert.equal((await db.query('select (end_date=($2::date-1)) correct from public.vendor_prices where id=$1',[oldId,f.new_start])).rows[0].correct,true);
   for(const [date,expectedId] of [[f.old_stop,oldId],[f.new_start,replacement.id]]){const selected=selectCurrentPrices(rows,date);assert.equal(selected.length,1);assert.equal(selected[0].id,expectedId);}
   report.cases.push({label:f.label,rows:actual,old_stop_is_new_start_minus_one:true,one_price_on_each_boundary:true});
   if(!main)main={vendor,product,expected:[{amount:'NT$ 71 / kg',range:'2026-12-01 ～ 現在',state:'目前使用'},{amount:'NT$ 70 / kg',range:'2026-11-15 ～ 2026-11-30',state:'已停用'}]};
  }
  // Serve only an in-memory synthetic read adapter; not real Supabase Auth/PostgREST.
  const require=createRequire(import.meta.url),sdk=readFileSync(resolve(require.resolve('supabase-browser-sdk'),'../umd/supabase.js'),'utf8')+'\nexport const createClient=supabase.createClient;';
  let origin;const apiPaths=[];
  server=createServer(async(req,res)=>{
   try{
    const requestUrl=new URL(req.url,'http://127.0.0.1'),path=requestUrl.pathname;
    if(path==='/config.local.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end('export default '+JSON.stringify({supabaseUrl:origin,supabaseKey:'sb_publishable_synthetic',storageBucket:'factory-photos-test'}));}
    if(path.startsWith('/rest/v1/')){
     assert.equal(req.method,'GET');apiPaths.push(path);const table=path.slice('/rest/v1/'.length);
     assert.ok(['profiles','products','vendor_prices','vendors'].includes(table));
     let data=table==='profiles'?[{role:'staff',active:true}]:await tableRows(table);
     // Original readAllRows probes past even a short page using UUID order/cursor.
     if(table!=='profiles'){data.sort((a,b)=>a.id.localeCompare(b.id));const cursor=requestUrl.searchParams.get('id');if(cursor?.startsWith('gt.'))data=data.filter(row=>row.id>cursor.slice(3));data=data.slice(0,Number(requestUrl.searchParams.get('limit')||500));}
     res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify(data));
    }
    assert.equal(req.method,'GET');const file=resolve(root,'.'+path);if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
    const bytes=await readFile(file);res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':'text/javascript'});res.end(bytes);
   }catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
  const executablePath=[process.env.TEST_BROWSER_PATH,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].filter(Boolean).find(existsSync);assert.ok(executablePath,'Original page browser required');
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});const context=await browser.newContext();const blocked=[],errors=[];
  const syntheticUser=randomUUID(),encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
  const token=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:syntheticUser,exp:4102444800,role:'authenticated'})+'.synthetic';
  const session={access_token:token,refresh_token:'SYNTHETIC_ONLY',token_type:'bearer',expires_in:3600,expires_at:4102444800,user:{id:syntheticUser,email:'staff@example.invalid',aud:'authenticated',role:'authenticated'}};
  await context.addInitScript(({origin,session})=>{if(location.origin===origin)localStorage.setItem('sb-127-auth-token',JSON.stringify(session));},{origin,session});
  await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname==='esm.sh'&&url.pathname==='/@supabase/supabase-js@2.116.0')return route.fulfill({status:200,contentType:'text/javascript',body:sdk});if(url.origin===origin)return route.continue();blocked.push(url.hostname);return route.abort();});
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date('2026-12-11T04:00:00Z'));
  await page.goto(origin+'/calculator/index.html');
  try{await page.locator('[data-vendor-id="'+main.vendor+'"]').click();}catch(error){console.log('SYNTHETIC UI DIAGNOSTIC '+JSON.stringify({vendor_status:await page.locator('#vendorStatus').innerText(),errors,blocked,api_get_paths:apiPaths}));throw error;}
  await page.getByRole('button',{name:'詳細',exact:true}).click();
  const visible=await page.locator('.priceHistoryRow').evaluateAll(rows=>rows.map(row=>({amount:row.querySelector('.amount').textContent.trim(),range:row.querySelector('.range').textContent.trim(),state:row.querySelector('.state').textContent.trim()})));
  assert.deepEqual(visible,main.expected,'each displayed amount must match its own effective/stop dates, not another row');
  assert.equal((await page.locator('#dDate').innerText()).trim(),'2026-12-01');assert.match(await page.locator('#dPrice').innerText(),/^NT\$\s+71\s*\/\s*kg$/);
  assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
  const screenshot=await page.locator('#dPriceHistory').screenshot();
  report.employee_ui={original_page_unchanged:true,synthetic_auth_rest_adapter:true,real_hosted_auth_tested:false,frozen_taipei_date:'2026-12-11',rows:visible,current_detail:{unit_price:71,unit:'kg',effective_date:'2026-12-01'},row_price_dates_matched:true,source_sha256:createHash('sha256').update(await readFile(resolve(root,'calculator/index.html'))).digest('hex'),screenshot_sha256:createHash('sha256').update(screenshot).digest('hex'),api_get_paths:[...new Set(apiPaths)]};
  report.completed_at=new Date().toISOString();await mkdir('tests/tmp/price-periods',{recursive:true});await writeFile('tests/tmp/price-periods/employee-history.png',screenshot);await writeFile('tests/tmp/price-periods/receipt.json',JSON.stringify(report,null,2)+'\n');
  console.log('SYNTHETIC PRICE PERIODS PASS '+JSON.stringify(report));await context.close();
 }finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await db.close();}
});
