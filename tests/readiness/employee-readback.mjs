import assert from 'node:assert/strict';import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';import {readFileSync,existsSync} from 'node:fs';
import {resolve,sep,extname} from 'node:path';import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';import {chromium} from 'playwright-core';

// Unmodified employee HTML/scripts, real disposable Auth/PostgREST/Edge/Storage.
// Only config.local.js and the pinned SDK delivery are supplied by this harness.
export async function employeeReadback({status,session,fixtures,preserveTestBucket=false,expectedHistory}){
 const root=resolve(import.meta.dirname,'../..'),base=new URL(status.API_URL);
 assert.equal(base.protocol,'http:');assert.ok(['localhost','127.0.0.1'].includes(base.hostname));
 const require=createRequire(import.meta.url);
 const sdk=readFileSync(resolve(require.resolve('@supabase/supabase-js'),'../umd/supabase.js'),'utf8')+'\nexport const createClient=supabase.createClient;';
 const server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/config.local.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end('export default '+JSON.stringify({supabaseUrl:status.API_URL,supabaseKey:status.ANON_KEY,storageBucket:'factory-photos-test'}));}
  const file=resolve(root,'.'+pathname);if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
  try{res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':'text/javascript'});res.end(await readFile(file));}catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const executablePath=[process.env.TEST_BROWSER_PATH,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].filter(Boolean).find(existsSync);assert.ok(executablePath);
 let browser;const report={unmodified_employee_pages:true,real_local_services:true,api_response_mocks:0,local_bucket_alias_only:!preserveTestBucket,remote_connections:0,ui_business_writes:0};
 try{
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});const context=await browser.newContext();const errors=[],blocked=[];
  await context.addInitScript(({key,session,origin})=>{if(location.origin===origin)localStorage.setItem(key,JSON.stringify(session));},{origin,key:'sb-'+base.hostname.split('.')[0]+'-auth-token',session});
  await context.route('**/*',route=>{
   const request=route.request(),url=new URL(request.url());
   if(url.hostname==='esm.sh'&&url.pathname.startsWith('/@supabase/supabase-js'))return route.fulfill({status:200,contentType:'text/javascript',body:sdk});
   if(url.origin===origin)return route.continue();
   if(url.origin===base.origin){
    if(!['GET','HEAD','OPTIONS'].includes(request.method())&&!(request.method()==='POST'&&url.pathname.startsWith('/storage/v1/object/sign/'))){blocked.push(request.method()+' '+url.pathname);return route.abort();}
    if(!preserveTestBucket)url.pathname=url.pathname.replace('/factory-photos-test/','/factory-photos/');
    return route.continue({url:url.href});
   }
   blocked.push(url.hostname);return route.abort();
  });
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
  console.log('EMPLOYEE READBACK vendors');await page.goto(origin+'/vendors/index.html');await page.locator('[data-id="'+fixtures.vendor_id+'"]').click();
  assert.match(await page.locator('#detail').innerText(),/MINIMUM_ENTRY_UI_READBACK/);report.vendor_note_visible=true;
  console.log('EMPLOYEE READBACK product, price history and photo');await page.goto(origin+'/calculator/index.html');await page.locator('[data-vendor-id="'+fixtures.vendor_id+'"]').click();
  assert.match(await page.locator('#grid .price').innerText(),/71/);await page.getByRole('button',{name:'詳細',exact:true}).click();
  assert.match(await page.locator('#dPrice').innerText(),/71.*kg/);assert.match(await page.locator('#dMaterial').innerText(),/SYNTHETIC_STEEL/);
  assert.equal(await page.locator('.priceHistoryRow').count(),2);const history=await page.locator('#dPriceHistory').innerText();assert.match(history,/70/);assert.match(history,/71/);
  if(expectedHistory){const pairs=await page.locator('.priceHistoryRow').evaluateAll(rows=>rows.map(row=>({amount:row.querySelector('.amount').textContent.trim(),range:row.querySelector('.range').textContent.trim()})));assert.deepEqual(pairs,expectedHistory);report.price_history_rows=pairs;report.price_dates_matched_per_row=true;}
  await page.waitForFunction(()=>document.querySelector('#detailPhoto img')?.naturalWidth===640);report.price_unit_history_visible=true;report.product_photo_decoded=true;
  console.log('EMPLOYEE READBACK shipment and photo');await page.goto(origin+'/board/index.html');await page.locator('[data-tab="shipped"]').click();await page.locator('#allShipDates').click();await page.locator('#search').fill('MINIMUM_SYNTHETIC');
  await page.waitForFunction(()=>document.getElementById('tbody').textContent.includes('213'));
  const row=page.locator('#tbody tr').filter({hasText:'MINIMUM_ITEM'});assert.equal(await row.count(),1);await row.locator('[data-edit]').click();
  assert.equal(await page.locator('#eNote').inputValue(),'MINIMUM_SHIPMENT_READBACK');await page.waitForFunction(()=>document.querySelector('#eGallery img')?.naturalWidth===640);
  report.shipped_record_amount_note_visible=true;report.shipment_photo_decoded=true;
  report.page_source_sha256={};for(const path of ['vendors/index.html','calculator/index.html','board/index.html'])report.page_source_sha256[path]=createHash('sha256').update(await readFile(resolve(root,path))).digest('hex');
  assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);await context.close();return report;
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
