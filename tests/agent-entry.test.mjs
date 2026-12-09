import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';
import { rebuild } from './rebuild/replay.mjs';
import { platform, userId } from './longevity/local-platform.mjs';
import { createTestEntry, createMainEntry, validateOperationEnvelope, MAIN_PROJECT, MAIN_URL, MAIN_BUCKET, TEST_PROJECT, TEST_URL, TEST_BUCKET } from '../agent/test-client.mjs';
import { openTestSession } from '../agent/test-session.mjs';
const token='offline.'+Buffer.from(JSON.stringify({iss:TEST_URL+'/auth/v1',sub:userId,role:'authenticated'})).toString('base64url')+'.offline';
const key='sb_publishable_offline';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
const json=(data,status=200)=>new Response(JSON.stringify(data,(k,v)=>['effective_date','end_date','received_date','due_date'].includes(k)&&typeof v==='string'?v.slice(0,10):v),{status,headers:{'Content-Type':'application/json'}});
const ident=value=>{assert.match(value,/^[a-z_]+$/);return '"'+value+'"'};

test('agent entry refuses production, service keys and foreign user tokens before any network',()=>{
  let calls=0;const fetchImpl=()=>{calls++;throw new Error('unexpected network')};
  for(const options of [{projectId:'icqdmzndjmxffnlciijs'},{publishableKey:'sb_secret_bad'},{accessToken:'invalid'},{publishableKey:'x.'+Buffer.from(JSON.stringify({ref:TEST_PROJECT,role:'service_role'})).toString('base64url')+'.x'}]) {
    assert.throws(()=>createTestEntry({projectId:TEST_PROJECT,publishableKey:key,accessToken:token,fetchImpl,...options}));
  }
  assert.equal(calls,0);
});

test('session loader refuses production before login or any request',async()=>{
 const names=['TEST_CLOUD_PROJECT_ID','TEST_CLOUD_PUBLISHABLE_KEY'];
 const before=names.map(k=>process.env[k]),original=globalThis.fetch;let calls=0;
 try{
  process.env.TEST_CLOUD_PROJECT_ID='icqdmzndjmxffnlciijs';process.env.TEST_CLOUD_PUBLISHABLE_KEY=key;
  globalThis.fetch=async()=>{calls++;throw new Error('unexpected network')};
  await assert.rejects(openTestSession(),/Only factory-board-test/);assert.equal(calls,0);
 }finally{names.forEach((k,i)=>{if(before[i]===undefined)delete process.env[k];else process.env[k]=before[i]});globalThis.fetch=original}
});

test('operation shape rejects credential fields and unsupported actions before authentication',async()=>{
 let calls=0;
 const client=createTestEntry({projectId:TEST_PROJECT,publishableKey:key,accessToken:token,fetchImpl:async()=>{calls++;throw new Error('unexpected network')}});
 await assert.rejects(client.execute({action:'read',entity:'shipments',password:'synthetic-only'}),/Unsupported field/);
 await assert.rejects(client.execute({action:'vendor.create',request_id:randomUUID(),data:{short_name:'Synthetic',password:'synthetic-only'}}),/Unsupported field/);
 await assert.rejects(client.execute({action:'execute_sql',query:'select 1'}),/Unsupported action/);
 assert.equal(calls,0);
 assert.doesNotThrow(()=>validateOperationEnvelope({action:'read',entity:'shipments',limit:1}));
});

test('external credential references stay bound to the test project and redact malformed input',async()=>{
 const temp=await mkdtemp(resolve(tmpdir(),'factory-entry-reference-'));
 const file=resolve(temp,'credentials.local.json');
 const env={TEST_CLOUD_PROJECT_ID:TEST_PROJECT,TEST_CLOUD_PUBLISHABLE_KEY:key,TEST_CLOUD_ACCESS_TOKEN:token};
 const original=globalThis.fetch;let calls=0;
 try{
  globalThis.fetch=async()=>{calls++;throw new Error('unexpected network')};
  await writeFile(file,JSON.stringify({projectId:TEST_PROJECT,publishableKey:key}));
  const session=await openTestSession({credentialFile:file,env});assert.equal(session.accessToken,token);await session.close();
  await writeFile(file,JSON.stringify({projectId:'icqdmzndjmxffnlciijs',publishableKey:key}));
  await assert.rejects(openTestSession({credentialFile:file,env}),/must identify factory-board-test/);
  await writeFile(file,'SYNTHETIC_CREDENTIAL_MARKER');
  await assert.rejects(openTestSession({credentialFile:file,env}),e=>/file is invalid/.test(e.message)&&!e.message.includes('SYNTHETIC_CREDENTIAL_MARKER'));
  await assert.rejects(openTestSession({credentialFile:resolve(temp,'missing.json'),env}),/file is missing/);
  assert.equal(calls,0);
 }finally{globalThis.fetch=original;await rm(temp,{recursive:true,force:true})}
});

test('CLI refuses credential-shaped operations before login or operation archival',async()=>{
 const temp=await mkdtemp(resolve(tmpdir(),'factory-entry-cli-'));
 const file=resolve(temp,'operation.json'),id=randomUUID();
 const archive=new URL('./tmp/agent-operations/'+id+'.json',import.meta.url);
 try{
  await writeFile(file,JSON.stringify({action:'vendor.create',request_id:id,data:{short_name:'Synthetic',password:'SYNTHETIC_CREDENTIAL_MARKER'}}));
  assert.equal(existsSync(archive),false);
  const result=spawnSync(process.execPath,[fileURLToPath(new URL('../agent/run-test.mjs',import.meta.url)),file],{encoding:'utf8',env:{...process.env,TEST_CLOUD_PROJECT_ID:'icqdmzndjmxffnlciijs'}});
  assert.equal(result.status,1);assert.match(result.stderr,/Unsupported field: password/);
  assert.ok(!result.stderr.includes('SYNTHETIC_CREDENTIAL_MARKER'));assert.equal(existsSync(archive),false);
 }finally{await rm(temp,{recursive:true,force:true})}
});

test('prepared main binding stays disabled without complete actor-bound activation',()=>{
 let calls=0;const fetchImpl=async()=>{calls++;throw new Error('unexpected network')};
 const accessToken='offline.'+Buffer.from(JSON.stringify({iss:MAIN_URL+'/auth/v1',sub:userId,role:'authenticated'})).toString('base64url')+'.offline';
 const options={projectId:MAIN_PROJECT,publishableKey:key,accessToken,fetchImpl};
 assert.throws(()=>createMainEntry(options),/disabled/);
 assert.throws(()=>createMainEntry({...options,activation:{enabled:false}}),/disabled/);
 assert.throws(()=>createMainEntry({...options,activation:{enabled:true,project_id:MAIN_PROJECT,allowed_actions:['read']}}),/Incomplete/);
 const activation={enabled:true,project_id:MAIN_PROJECT,expected_user_id:userId,allowed_actions:['read'],authorization_reference:'synthetic-offline-approval-only'};
 assert.throws(()=>createMainEntry({...options,activation,projectId:TEST_PROJECT}),/does not match/);
 assert.throws(()=>createMainEntry({...options,activation:{...activation,expected_user_id:randomUUID()}}),/actor differs/);
 assert.throws(()=>createMainEntry({...options,activation:{...activation,allowed_actions:['execute_sql']}}),/Incomplete/);
 assert.equal(calls,0);
});

test('prepared main binding mock uses only fixed main targets and enforces action scope',async()=>{
 const id=randomUUID(),photoRequest=randomUUID(),calls=[];
 const accessToken='offline.'+Buffer.from(JSON.stringify({iss:MAIN_URL+'/auth/v1',sub:userId,role:'authenticated'})).toString('base64url')+'.offline';
 const activation={enabled:true,identity_mode:'dedicated-scoped',project_id:MAIN_PROJECT,expected_user_id:userId,allowed_actions:['read','photo.upload'],authorization_reference:'synthetic-offline-approval-only'};
 const fetchImpl=async(url,options)=>{
  const u=new URL(url);assert.equal(u.origin,MAIN_URL);calls.push({path:u.pathname,method:options.method});
  if(u.pathname==='/auth/v1/user')return json({id:userId});
  if(u.pathname==='/rest/v1/profiles')return json([]);
  if(u.pathname==='/rest/v1/rpc/factory_agent_status')return json({enabled:true,scopes:['read','photo.product.upload']});
  if(u.pathname==='/rest/v1/rpc/factory_agent_execute'){const op=JSON.parse(options.body).p_operation;const path='products/'+id+'/agent-'+op.request_id+'-'+op.sha256+'.png';return json(op.action==='photo.prepare'?{storage_path:path,state:'ready'}:{product:{id,reference_photo_path:path},storage_path:path,replayed:false});}
  if(u.pathname==='/rest/v1/products')return json([{id,reference_photo_path:null}]);
  if(u.pathname.startsWith('/storage/v1/object/authenticated/')){assert.ok(u.pathname.startsWith('/storage/v1/object/authenticated/'+MAIN_BUCKET+'/'));return json({message:'Object not found'},404);}
  if(u.pathname.startsWith('/storage/v1/object/')){assert.ok(u.pathname.startsWith('/storage/v1/object/'+MAIN_BUCKET+'/'));return json({Key:'synthetic'});}
  if(u.pathname==='/functions/v1/product-photos'){const body=JSON.parse(options.body);return json({product:{id,reference_photo_path:body.storage_path},replayed:false},201);}
  throw new Error('Unexpected mock path');
 };
 assert.throws(()=>createMainEntry({projectId:MAIN_PROJECT,publishableKey:key,accessToken,activation:{...activation,identity_mode:undefined},fetchImpl}),/require dedicated scoped/);
 const client=createMainEntry({projectId:MAIN_PROJECT,publishableKey:key,accessToken,activation,fetchImpl});
 assert.equal((await client.execute({action:'read',entity:'products',id})).record.id,id);
 const before=calls.length;
 await assert.rejects(client.execute({action:'vendor.create',request_id:randomUUID(),data:{short_name:'Synthetic'}}),/Action is disabled/);
 assert.equal(calls.length,before,'scope must be checked before authentication or writes');
 const result=await client.execute({action:'photo.upload',kind:'product',id,request_id:photoRequest,image_base64:png.toString('base64'),content_type:'image/png',previous_storage_path:null});
 assert.ok(result.storage_path.startsWith('products/'+id+'/'));
 assert.ok(calls.some(c=>c.path.startsWith('/storage/v1/object/'+MAIN_BUCKET+'/')));
 // All traffic above was intercepted by this explicit mock; no real main request occurred.
});

test('agent writes use real candidate SQL/Edge, recover lost replies, and appear in the unchanged staff board (offline)',{timeout:120000},async t=>{
 const db=await rebuild();let browser,server;
 const shipments=platform(db),products=platform(db,'product-photos');
 products.state.objects=shipments.state.objects;
 const objects=shipments.state.objects;
 let loseShipment=false,losePhoto=false,loseUpload=false,losePrice=false,calls=0;
 const vendor=randomUUID(),productRequest=randomUUID();let product,shipment,shipmentPhoto;
 const tables=new Set(['profiles','vendors','products','vendor_prices','shipments','shipment_photos']);
 try{
  await db.query("insert into auth.users values($1,'codex-agent@example.invalid')",[userId]);
  await db.query("insert into public.profiles(user_id,email,role,active) values($1,'codex-agent@example.invalid','admin',true)",[userId]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[userId]);
  const fetchImpl=async(url,options={})=>{
   calls++;const u=new URL(url),method=options.method||'GET';
   assert.equal(u.origin,TEST_URL);assert.equal(options.redirect,'error');
   assert.equal(options.headers.Authorization,'Bearer '+token);
   const path=u.pathname,body=options.body&&!Buffer.isBuffer(options.body)?JSON.parse(options.body):options.body;
   if(path==='/auth/v1/user')return json({id:userId});
   if(path.startsWith('/functions/v1/')){
    const engine=path.endsWith('shipments')?shipments:products;
    const result=await engine.send(method,body,options.headers['Idempotency-Key']);
    if((loseShipment&&body?.item_name)||(losePhoto&&body?.action==='attach_photo')){loseShipment=false;losePhoto=false;throw new Error('injected lost committed response')}
    return json(result.body,result.status);
   }
   if(path.startsWith('/storage/v1/object/')){
    const match=path.match(/^\/storage\/v1\/object\/(?:authenticated\/)?([^/]+)\/(.+)$/);assert.ok(match);assert.equal(match[1],TEST_BUCKET);
    const name=decodeURIComponent(match[2]);
    if(method==='GET')return objects.has(name)?new Response(objects.get(name)):json({message:'Object not found'},404);
    assert.equal(method,'POST');assert.equal(options.headers['x-upsert'],'false');
    if(objects.has(name))return json({message:'Already exists'},409);
    objects.set(name,body);
    if(loseUpload){loseUpload=false;throw new Error('injected lost Storage upload response')}
    return json({Key:name});
   }
   try{
    if(path.startsWith('/rest/v1/rpc/')){
     const name=path.split('/').at(-1),keys=Object.keys(body);
     assert.ok(['create_product_with_initial_price_idempotent','replace_vendor_price'].includes(name));
     const row=(await db.query(`select public.${ident(name)}(${keys.map((k,i)=>ident(k)+'=> $'+(i+1)).join(',')}) as result`,keys.map(k=>body[k]))).rows[0].result;
     if(losePrice){losePrice=false;throw Object.assign(new Error('injected lost price response'),{transport:true})}
     return json(row);
    }
    const table=path.split('/').at(-1);assert.ok(tables.has(table),table);
    const args=[],where=[];
    for(const [column,filter]of u.searchParams){
     if(['select','order','limit'].includes(column))continue;
     const dot=filter.indexOf('.'),operator=filter.slice(0,dot),value=filter.slice(dot+1);assert.ok(['eq','gt'].includes(operator));
     args.push(value);where.push(`${ident(column)}${operator==='eq'?'=':'>'}$${args.length}`);
    }
    const clause=where.length?' where '+where.join(' and '):'';
    if(method==='GET'){
     const limit=Number(u.searchParams.get('limit')||200);assert.ok(limit<=200);
     return json((await db.query(`select * from public.${ident(table)}${clause} order by ${table==='profiles'?'user_id':'id'} limit ${limit}`,args)).rows);
    }
    if(method==='POST'){
     const keys=Object.keys(body);return json((await db.query(`insert into public.${ident(table)}(${keys.map(ident)})values(${keys.map((_,i)=>'$'+(i+1))})returning *`,Object.values(body))).rows,201);
    }
    assert.equal(method,'PATCH');
    const assignments=Object.entries(body).map(([k,v])=>{args.push(v);return `${ident(k)}=$${args.length}`});
    return json((await db.query(`update public.${ident(table)} set ${assignments.join(',')}${clause} returning *`,args)).rows);
   }catch(e){if(e.transport)throw e;return json({message:e.message},e.code==='23505'?409:400)}
  };
  const client=createTestEntry({projectId:TEST_PROJECT,publishableKey:key,accessToken:token,fetchImpl});
  await t.test('vendor creation uses a stable ID and rejects changed retries',async()=>{
   const op={action:'vendor.create',request_id:vendor,data:{short_name:'測試入口廠商',code:'AGENT'}};
   assert.equal((await client.execute(op)).replayed,false);assert.equal((await client.execute(op)).replayed,true);
   await assert.rejects(client.execute({...op,data:{short_name:'changed'}}),/different data/);
   assert.equal((await db.query('select count(*)::int n from public.vendors')).rows[0].n,1);
  });
  await t.test('product and initial price use the existing atomic RPC; history uses replace RPC',async()=>{
   const op={action:'product.create',request_id:productRequest,data:{name:'測試入口商品',vendor_id:vendor,unit_price:50,minimum_charge:80,unit:'kg',price_note:'保留備註',vendor_process:'保留製程',effective_date:'2026-01-01'}};
   const first=await client.execute(op);product=first.product.id;
   assert.equal((await client.execute(op)).product.id,product);
   const before=(await client.execute({action:'read',entity:'vendor_prices'})).records[0];
   const replace={action:'price.replace',id:before.id,expected_updated_at:before.updated_at,data:{unit_price:70,unit:'kg',effective_date:'2026-02-01'}};
   losePrice=true;await assert.rejects(client.execute(replace),/lost price/);
   const recovered=await client.execute(replace);assert.equal(recovered.replayed,true);assert.equal(Number(recovered.record.unit_price),70);assert.equal(Number(recovered.record.minimum_charge),80);assert.equal(recovered.record.note,'保留備註');assert.equal(recovered.record.process_name,'保留製程');
   const rows=(await db.query('select * from public.vendor_prices order by effective_date')).rows;
   assert.equal(rows.length,2);assert.equal(Number(rows[0].unit_price),50);assert.equal(rows[0].end_date.toISOString().slice(0,10),'2026-01-31');
  });
  await t.test('one intake after a committed response is lost and retried',async()=>{
   const op={action:'shipment.create',request_id:randomUUID(),data:{vendor_id:vendor,product_id:product,weight_kg:3,location:'蘆洲',intake_group_label:'測試入口進貨',received_date:'2026-12-08'}};
   loseShipment=true;await assert.rejects(client.execute(op),/lost committed/);
   const result=await client.execute(op);shipment=result.shipment.id;assert.equal(result.replayed,true);
   assert.equal((await db.query('select count(*)::int n from public.shipments')).rows[0].n,1);
   await assert.rejects(client.execute({...op,data:{...op.data,weight_kg:4}}),/different shipment data/);
  });
  await t.test('photo upload and association both recover after lost responses without duplicate links',async()=>{
   const op={action:'photo.upload',kind:'shipment',id:shipment,request_id:randomUUID(),image_base64:png.toString('base64'),content_type:'image/png'};
   loseUpload=true;await assert.rejects(client.execute(op),/lost Storage/);
   losePhoto=true;await assert.rejects(client.execute(op),/lost committed/);
   shipmentPhoto=await client.execute(op);assert.equal(shipmentPhoto.replayed,true);
   assert.equal(objects.size,1);assert.equal((await db.query('select count(*)::int n from public.shipment_photos')).rows[0].n,1);
   await assert.rejects(client.execute({...op,kind:'product',id:product}),/previous_storage_path/);
   const productPhoto=await client.execute({...op,kind:'product',id:product,request_id:randomUUID(),previous_storage_path:null});
   assert.equal((await db.query('select reference_photo_path from public.products where id=$1',[product])).rows[0].reference_photo_path,productPhoto.storage_path);
  });
  await t.test('reads paginate; staff can read but cannot use mutations',async()=>{
   const first=await client.execute({action:'read',entity:'vendor_prices',limit:1});assert.equal(first.records.length,1);assert.ok(first.next_cursor);
   assert.equal((await client.execute({action:'read',entity:'vendor_prices',limit:1,cursor:first.next_cursor})).records.length,1);
   await db.query("update public.profiles set role='staff' where user_id=$1",[userId]);
   assert.equal((await client.execute({action:'read',entity:'shipments'})).records.length,1);
   await assert.rejects(client.execute({action:'vendor.create',request_id:randomUUID(),data:{short_name:'denied'}}),/Admin required/);
   await db.query("update public.profiles set role='admin' where user_id=$1",[userId]);
  });
  await t.test('stale updates and unrecognized fields fail closed',async()=>{
   await assert.rejects(client.execute({action:'vendor.update',id:vendor,expected_updated_at:'2000-01-01T00:00:00Z',data:{short_name:'stale'}}),/changed/);
   await assert.rejects(client.execute({action:'vendor.update',id:vendor,expected_updated_at:'x',data:{role:'admin'}}),/Unsupported field/);
   const current=(await client.execute({action:'read',entity:'vendors',id:vendor})).record;
   assert.equal((await client.execute({action:'vendor.update',id:vendor,expected_updated_at:current.updated_at,data:{note:'入口修改'}})).record.note,'入口修改');
  });
  await t.test('shipping refuses ambiguous or unsupported pricing before mutation',async()=>{
   const base={action:'shipment.create',request_id:randomUUID(),data:{vendor_id:vendor,product_id:product,status:'已出貨',weight_kg:3}};
   await assert.rejects(client.execute({action:'price.create',request_id:randomUUID(),data:{vendor_id:vendor,product_id:product,unit_price:99,unit:'kg',effective_date:'2026-03-01'}}),/overlaps/);
   // Reproduce pre-existing ambiguous legacy data without allowing the new entry to create it.
   const extra={record:(await db.query("insert into public.vendor_prices(vendor_id,vendor_name,product_id,unit_price,unit,effective_date)values($1,'測試入口廠商',$2,99,'kg','2026-03-01')returning *",[vendor,product])).rows[0]};
   await assert.rejects(client.execute(base),/exactly one/);
   await db.query('delete from public.vendor_prices where id=$1',[extra.record.id]);
   await db.query("update public.vendor_prices set unit='件' where end_date is null");
   await assert.rejects(client.execute(base),/cannot safely price/);
   assert.equal((await db.query('select count(*)::int n from public.shipments')).rows[0].n,1);
   await db.query("update public.vendor_prices set unit='kg' where end_date is null");
  });
  await t.test('unchanged employee board displays the intake and its linked image from the same data',async()=>{
   const root=resolve(import.meta.dirname,'..');
   const sdk=`export function createClient(){return {auth:{getSession:async()=>({data:{session:{user:{id:'${userId}',email:'staff@example.invalid'},access_token:'offline'}}}),onAuthStateChange:()=>({}),signOut:async()=>({})},from(table){let filters=[],cursor='';const q={select:()=>q,eq:(k,v)=>{filters.push([k,v]);return q},order:()=>q,limit:()=>q,gt:(k,v)=>{cursor=v;return q},maybeSingle:async()=>({data:{role:'staff',active:true,display_name:'測試員工'}}),then:async done=>done({data:(await(await fetch('/fixture/rows/'+table)).json()).filter(r=>r.id>cursor&&filters.every(([k,v])=>r[k]===v)),error:null})};return q},storage:{from:()=>({createSignedUrl:async path=>({data:{signedUrl:'/fixture/photo/'+encodeURIComponent(path)}})})}}}`;
   server=createServer(async(req,res)=>{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    if(path==='/config.local.js'){res.setHeader('Content-Type','text/javascript');return res.end(`export default {supabaseUrl:'${TEST_URL}',supabaseKey:'${key}',storageBucket:'${TEST_BUCKET}'}`)}
    if(path.startsWith('/fixture/rows/')){const table=path.split('/').at(-1);assert.ok(tables.has(table));return res.end(JSON.stringify((await db.query('select * from public.'+ident(table)+' order by id')).rows))}
    if(path.startsWith('/fixture/photo/')){const bytes=objects.get(decodeURIComponent(path.slice('/fixture/photo/'.length)));if(!bytes){res.writeHead(404).end();return}res.setHeader('Content-Type','image/png');return res.end(bytes)}
    const file=resolve(root,'.'+path);if(!file.startsWith(root+sep)){res.writeHead(403).end();return}
    try{res.setHeader('Content-Type',['.js','.mjs'].includes(extname(file))?'text/javascript':'text/html');res.end(await readFile(file))}catch{res.writeHead(404).end()}
   });
   await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
   const executable=[process.env.TEST_BROWSER_PATH,'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable',chromium.executablePath()].filter(Boolean).find(existsSync);
   assert.ok(executable,'Chromium is required; set TEST_BROWSER_PATH. Never skip this check.');
   browser=await chromium.launch({executablePath:executable,headless:true,args:['--no-sandbox']});
   const context=await browser.newContext();const blocked=[];
   await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='esm.sh')return route.fulfill({status:200,contentType:'text/javascript',body:sdk});
    if(u.origin===TEST_URL&&u.pathname==='/functions/v1/shipments'){
     const result=await shipments.send('GET');return route.fulfill({status:result.status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(result.body)});
    }
    if(u.origin===`http://127.0.0.1:${port}`)return route.continue();
    blocked.push(u.href);return route.abort();
   });
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(`http://127.0.0.1:${port}/board/index.html`);
   await page.waitForFunction(()=>document.getElementById('cActive').textContent==='1');
   assert.match(await page.locator('#tbody').textContent(),/測試入口廠商/);assert.match(await page.locator('#tbody').textContent(),/測試入口商品/);
   await page.locator('#tbody [data-edit]').click();
   await page.locator('#eGallery img').waitFor();
   assert.equal(await page.locator('#eGallery img').count(),1);
   assert.equal(await page.locator('#eGallery img').evaluate(img=>img.complete&&img.naturalWidth===1),true);
   await mkdir(new URL('./tmp/',import.meta.url),{recursive:true});
   await page.locator('#eGallery').scrollIntoViewIfNeeded();
   await page.screenshot({path:new URL('./tmp/agent-entry-original-board.png',import.meta.url).pathname,fullPage:true});
   assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
  });
  await t.test('shipment modifications and shipping retain original Edge snapshots',async()=>{
   let current=(await client.execute({action:'read',entity:'shipments',id:shipment})).record;
   const progressed=await client.execute({action:'shipment.update',id:shipment,expected_updated_at:current.updated_at,data:{status:'處理中',note:'入口修改進度'}});
   assert.equal(progressed.shipment.status,'處理中');assert.equal(progressed.shipment.note,'入口修改進度');
   await assert.rejects(client.execute({action:'shipment.update',id:shipment,expected_updated_at:current.updated_at,data:{status:'完成待出貨'}}),/changed/);
   current=(await client.execute({action:'read',entity:'shipments',id:shipment})).record;
   const shipped=await client.execute({action:'shipment.update',id:shipment,expected_updated_at:current.updated_at,data:{status:'已出貨'}});
   assert.equal(Number(shipped.shipment.unit_price_snapshot),70);assert.equal(Number(shipped.shipment.calculated_amount_snapshot),210);
   current=(await client.execute({action:'read',entity:'shipments',id:shipment})).record;
   await assert.rejects(client.execute({action:'shipment.update',id:shipment,expected_updated_at:current.updated_at,data:{weight_kg:4}}),/history review/);
  });
  assert.ok(calls>30);
 }finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await db.close()}
});
