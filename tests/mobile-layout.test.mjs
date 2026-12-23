import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';

// Full application pages at phone/tablet/desktop viewports, with no production requests.
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'tests/tmp/mobile-review');
const beforeCommit='ed7b096d7fa65a9139279a75441cc348e937cffa';
const long='SYNTHETIC_'+ 'X'.repeat(64),vendor='合成手機測試廠商_'+long;
const note='合成備註：不要混批\n請於交期前確認_'+long;
const rows={
 vendors:[{id:'vendor-mobile',code:'999',short_name:vendor,invoice_title:vendor,is_active:true,address:long,billing_address:long,email:'synthetic@example.invalid',note}],
 vendor_sites:[],shipment_photos:[],
 products:[{id:'product-mobile',name:'合成長品名_'+long,is_active:true,material:long,standard_process:'研磨',process_notes:note}],
 vendor_prices:[
  {id:'price-old',product_id:'product-mobile',vendor_id:'vendor-mobile',vendor_name:vendor,unit_price:70,unit:'每件_'+long,effective_date:'2026-10-01',end_date:'2026-10-01',note},
  {id:'price-new',product_id:'product-mobile',vendor_id:'vendor-mobile',vendor_name:vendor,unit_price:120,unit:'每件_'+long,effective_date:'2026-10-02',end_date:null,note}
 ],
 dispatch_locations:[{id:'location-mobile',name:'合成叫車地點_'+long,sort_order:1,is_active:true,address:long,contact_name:'合成收件人',phone:'0000000000',note}]
};
const shipment={id:'shipment-mobile',vendor_id:'vendor-mobile',vendor_name:vendor,item_name:'合成長品名_'+long,material:long,process:'研磨',boxes:'1',weight_kg:3,location:'蘆洲',status:'未開始',due_date:'2026-10-04',note,updated_at:'2026-10-02T00:00:00Z'};
const sdk=`export function createClient(){const rows=${JSON.stringify(rows)};
 const session=()=>new URLSearchParams(location.search).has('anonymous')&&!sessionStorage.getItem('mobile-signed')?null:{user:{id:'mobile-admin',email:'synthetic@example.invalid'},access_token:'offline-only'};
 return {auth:{getSession:async()=>({data:{session:session()}}),getUser:async()=>({data:{user:session()?.user}}),onAuthStateChange:()=>({}),signInWithPassword:async()=>{sessionStorage.setItem('mobile-signed','1');return{error:null}},signOut:async()=>({error:null})},
 from(table){let cursor='';const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,gt:(_k,v)=>{cursor=v;return q},then:done=>done({data:(rows[table]||[]).filter(r=>r.id>cursor).sort((a,b)=>a.id.localeCompare(b.id)),error:null}),maybeSingle:async()=>({data:{role:'admin',active:true,display_name:'合成測試管理員'},error:null})};return q}}
}`;

const dimensions=page=>page.evaluate(()=>({width:innerWidth,document:document.documentElement.scrollWidth,
 dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>({width:d.clientWidth,scroll:d.scrollWidth,left:d.getBoundingClientRect().left,right:d.getBoundingClientRect().right})),
 panels:[...document.querySelectorAll('#detail')].filter(e=>e.getClientRects().length).map(e=>({id:e.id,width:e.clientWidth,scroll:e.scrollWidth})),
 literalSlashN:[...document.querySelectorAll('main')].some(m=>[...m.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.includes('\\n')))
}));
async function usable(page,label,width){const d=await dimensions(page);assert.ok(d.document<=width+1&&d.width<=width+1,`${label}: page overflow ${JSON.stringify(d)}`);for(const dialog of d.dialogs){assert.ok(dialog.scroll<=dialog.width+1,`${label}: dialog overflow ${JSON.stringify(d)}`);assert.ok(dialog.left>=-1&&dialog.right<=width+1,`${label}: dialog leaves viewport`)}for(const panel of d.panels)assert.ok(panel.scroll<=panel.width+1,`${label}: internal details overflow ${JSON.stringify(d)}`);assert.equal(d.literalSlashN,false,`${label}: literal slash-n displayed`)}
async function phoneFields(page,width){if(width>600)return;const fields=await page.locator('input:not([type=checkbox]):not([type=hidden]),select,textarea').evaluateAll(els=>els.filter(e=>e.getClientRects().length).map(e=>({id:e.id,font:parseFloat(getComputedStyle(e).fontSize),height:e.getBoundingClientRect().height})));for(const f of fields)assert.ok(f.font>=16&&f.height>=44,`Phone input ${JSON.stringify(f)}`)}

test('Mobile rendered layout, shipment details, product history and safe form cancellation', {timeout:180000},async()=>{
 const browserPath=[process.env.TEST_BROWSER_PATH,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].filter(Boolean).find(existsSync);assert.ok(browserPath,'Mobile browser test required; no skips');
 await mkdir(out,{recursive:true});const report={baseline:[],after:[],productionRequests:0,blockedRequests:[]};
 const server=createServer(async(req,res)=>{try{let path=new URL(req.url,'http://127.0.0.1').pathname;const before=path.startsWith('/before/');if(before)path=path.slice('/before'.length);if(path.endsWith('/'))path+='index.html';
  if(path==='/config.local.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end("export default {supabaseUrl:'http://127.0.0.1:54321',supabaseKey:'test-only',storageBucket:'factory-photos-test'}");return}
  const file=resolve(root,'.'+path);if(!file.startsWith(root+sep)){res.writeHead(403).end();return}
  const content=before?execFileSync('git',['show',beforeCommit+':'+path.slice(1)],{cwd:root}):await readFile(file);
  res.writeHead(200,{'content-type':extname(file)==='.js'?'text/javascript':'text/html'});res.end(content);
 }catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;let browser;
 try{browser=await chromium.launch({executablePath:browserPath,headless:true});
  for(const before of [true,false])for(const [width,height] of (before?[[375,812]]:[[280,960],[320,960],[360,800],[375,812],[390,844],[768,1024],[1280,800]])){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<=600,hasTouch:width<=600,deviceScaleFactor:1});const errors=[],blocked=[];
   await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname==='esm.sh')return route.fulfill({status:200,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:sdk});if(u.origin===origin)return route.continue();
    if(u.origin==='http://127.0.0.1:54321'&&u.pathname==='/functions/v1/shipments'){
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'authorization'};
     if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
     if(route.request().method()==='GET')return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({shipments:[shipment]})});
    }const attempt={origin:u.origin,path:u.pathname,method:route.request().method()};blocked.push(attempt);report.blockedRequests.push(attempt);if(u.origin!=='http://127.0.0.1:54321')report.productionRequests++;return route.abort();});
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date('2026-10-02T04:00:00Z'));
   const prefix=before?'/before':'';const entry=origin+prefix;const evidence=async label=>{const d=await dimensions(page);(before?report.baseline:report.after).push({page:label,viewportWidth:width,viewportHeight:height,...d});if(width===375||(!before&&[280,320].includes(width)))await page.screenshot({path:resolve(out,`${before?'before':'after'}-${width}-${label}.png`),fullPage:true});if(!before)await usable(page,label,width)};
   await page.goto(entry+'/board/?anonymous=1');await page.locator('#authGate').waitFor({state:'visible'});await evidence('login');if(!before)await phoneFields(page,width);
   await page.locator('#loginEmail').fill('synthetic@example.invalid');await page.locator('#loginPassword').fill('synthetic-test-only');await page.locator('#loginBtn').click();await page.locator('#mobile .mcard').waitFor({state:width<=900?'visible':'attached'});
   const cardText=await page.locator('#mobile .mcard').innerText();(before?report.baseline:report.after).push({page:'shipment-details',width,hasNote:cardText.includes(note),hasDue:cardText.includes('2026-10-04')});if(!before){assert.ok(cardText.includes(note));assert.ok(cardText.includes('2026-10-04'))}await evidence('shipments');
   if(!before&&width<=900){const badge=await page.locator('#mobile .mhead>.pill').boundingBox();assert.ok(badge.height<40,'Status badge should not stretch with a long item name');const noteBox=await page.locator('#mobile .mnote').boundingBox(),gridBox=await page.locator('#mobile .mgrid').boundingBox();assert.ok(noteBox.width>=gridBox.width-2,'Shipment note must use the full card width')}
   await page.locator('#toggleForm').click();if(!before){await page.locator('#fVendor').fill(vendor);await page.locator('#fProduct').selectOption('product-mobile');await page.locator('#fPreview').waitFor({state:'visible'})}await evidence('intake-form');if(before){await context.close();continue}await phoneFields(page,width);await page.locator('#quickProduct').click();await evidence('quick-product-form');await phoneFields(page,width);await page.locator('#qCancel').click();await page.locator('#cancel').click();
   await page.locator(width<=900?'#mobile [data-edit]':'#tbody [data-edit]').click();await evidence('shipment-edit');await phoneFields(page,width);await page.locator('#mCancel').click();
   await page.getByRole('link',{name:'📚 產品／價格／製程知識庫',exact:true}).click();await page.locator('[data-vendor-id="vendor-mobile"]').click();await evidence('products');if(width<=600){for(const b of await page.locator('#grid .card .actions .btn,#newProduct,#linkProduct').all()){const box=await b.boundingBox();assert.ok(box.width>=80&&box.height>=44&&box.height<=70,'Product action labels must stay readable without vertical stacking')}}await page.getByRole('button',{name:'詳細',exact:true}).click();await page.locator('#dPriceHistory').scrollIntoViewIfNeeded();await evidence('product-history');
   const history=await page.locator('#dPriceHistory').innerText();assert.match(history,/70/);assert.match(history,/120/);assert.match(history,/2026-10-01/);assert.match(history,/2026-10-02/);assert.equal(await page.locator('.priceHistoryRow').count(),2);
   await page.locator('#detailClose').click();await page.locator('[data-price="price-new"]').click();await evidence('price-form');await phoneFields(page,width);assert.equal(await page.locator('#prDate').inputValue(),'2026-10-02');await page.locator('#cancelPrice').click();await page.locator('#newProduct').click();await evidence('product-form');if(!before)await phoneFields(page,width);await page.locator('#cancelProduct').click();
   await page.goto(entry+'/vendors/');await page.locator('#grid [data-id="vendor-mobile"]').click();await evidence('vendor-detail');await page.locator('#editVendor').click();await evidence('vendor-form');if(!before)await phoneFields(page,width);await page.locator('#cancelVendor').click();await page.locator('#closeDetail').click();
   await page.goto(entry+'/dispatch/');await page.locator('.card[data-id="location-mobile"]').click();await evidence('dispatch-detail');await page.locator('#newBtn').click();await evidence('dispatch-form');if(!before)await phoneFields(page,width);await page.locator('#cancelBtn').click();
   await page.goto(entry+'/account/');await page.locator('#passwordForm').waitFor({state:'visible'});await evidence('password-form');if(!before)await phoneFields(page,width);
   await page.goto(entry+'/');await evidence('toolbox');
   assert.deepEqual(errors,[]);assert.deepEqual(blocked,[],'No production or write requests are permitted');await context.close();
  }
  assert.ok(report.baseline.some(r=>r.hasNote===false&&r.hasDue===false),'Baseline must reproduce missing shipment details');
 }finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await new Promise(r=>server.close(r));}
});
