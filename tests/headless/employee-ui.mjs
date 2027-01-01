import assert from 'node:assert/strict';import {createServer} from 'node:http';import {readFile,mkdir,writeFile} from 'node:fs/promises';import {readFileSync,existsSync} from 'node:fs';import {resolve,sep,extname} from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {chromium} from 'playwright-core';
export async function pendingEmployeeUi({status,session,fixtures,stage}){
 const root=resolve(import.meta.dirname,'../..'),base=new URL(status.API_URL);assert.equal(base.protocol,'http:');assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
 const require=createRequire(import.meta.url),sdk=readFileSync(resolve(require.resolve('supabase-browser-sdk'),'../umd/supabase.js'),'utf8')+'\nexport const createClient=supabase.createClient;';
 const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://127.0.0.1').pathname;if(path==='/config.local.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end('export default '+JSON.stringify({supabaseUrl:status.API_URL,supabaseKey:status.ANON_KEY,storageBucket:'factory-photos'}));}const file=resolve(root,'.'+path);if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}try{res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':'text/javascript'});res.end(await readFile(file));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  const executablePath=[process.env.TEST_BROWSER_PATH,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].filter(Boolean).find(existsSync);assert.ok(executablePath);
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});const context=await browser.newContext({viewport:{width:360,height:800}}),errors=[],blocked=[];
  await context.addInitScript(({key,session,origin})=>{if(location.origin===origin)localStorage.setItem(key,JSON.stringify(session));},{origin,key:'sb-'+base.hostname.split('.')[0]+'-auth-token',session});
  await context.route('**/*',route=>{const request=route.request(),u=new URL(request.url());if(u.hostname==='esm.sh'&&u.pathname.startsWith('/@supabase/supabase-js'))return route.fulfill({status:200,contentType:'text/javascript',body:sdk});if(u.origin===origin)return route.continue();if(u.origin===base.origin&&(['GET','HEAD','OPTIONS'].includes(request.method())||(request.method()==='POST'&&u.pathname.startsWith('/storage/v1/object/sign/'))))return route.continue();blocked.push(request.method()+' '+u.pathname);return route.abort();});
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/calculator/index.html');await page.locator('[data-vendor-id="'+fixtures.vendor_id+'"]').click();
  const card=page.locator('#grid .card').filter({hasText:'HEADLESS_PENDING_ITEM'});assert.equal(await card.count(),1);
  const cardPrice=await card.locator('.price').innerText();if(stage==='pending')assert.equal(cardPrice,'待補價');else assert.match(cardPrice,/45\.5.*kg/);
  await card.getByRole('button',{name:'詳細',exact:true}).click();const detail=await page.locator('#dPrice').innerText();if(stage==='pending')assert.equal(detail,'待補價');else assert.match(detail,/45\.5.*kg/);
  await page.waitForFunction(()=>document.querySelector('#detailPhoto img')?.naturalWidth===640);
  const history=await page.locator('.priceHistoryRow').evaluateAll(rows=>rows.map(r=>({amount:r.querySelector('.amount').textContent.trim(),range:r.querySelector('.range').textContent.trim()})));
  assert.ok(history.some(r=>r.amount==='待補價'));assert.ok(!history.some(r=>/^NT\$\s+0(?:\s|$)/.test(r.amount)));
  if(stage==='priced'){assert.equal(history.length,3);assert.ok(history.some(r=>/45\.5/.test(r.amount)&&r.range===fixtures.date+' ～ '+fixtures.date));assert.ok(history.some(r=>/46/.test(r.amount)));}
  await mkdir('tests/tmp/headless',{recursive:true});await page.locator('#detailDialog').screenshot().then(bytes=>writeFile('tests/tmp/headless/'+stage+'-product.png',bytes));
  await page.goto(origin+'/board/index.html');await page.locator('[data-tab="shipped"]').click();await page.locator('#currentShipMonth').click();await page.locator('#search').fill('HEADLESS_PENDING_ITEM');
  const row=page.locator('#tbody tr').filter({hasText:'HEADLESS_PENDING_ITEM'});await row.waitFor();assert.equal(await row.count(),1);const rowText=await row.innerText();assert.match(rowText,/待補價/);assert.match(rowText,/未計入合計/);assert.ok(!/NT\$\s*0(?:\D|$)/.test(rowText));
  assert.equal(await page.locator('#shipYear').inputValue(),fixtures.date.slice(0,4));assert.equal(await page.locator('#shipMonth').inputValue(),fixtures.date.slice(5,7));
  await page.locator('#mobile').screenshot().then(bytes=>writeFile('tests/tmp/headless/'+stage+'-monthly.png',bytes));assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
  const source_hashes={};for(const f of ['calculator/index.html','board/index.html'])source_hashes[f]=createHash('sha256').update(await readFile(resolve(root,f))).digest('hex');
  return {stage,candidate_original_product_page:true,candidate_original_month_filter:true,width:360,product_price:detail,history,month_pending_not_zero:true,photo_decoded:true,ui_business_writes:0,api_response_mocks:0,source_hashes};
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
