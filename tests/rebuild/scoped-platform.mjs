import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {deflateSync} from 'node:zlib';
import {createScopedExecutor} from '../../agent/scoped/client.mjs';
import {ApiError} from '../../agent/test-client.mjs';
const scopes=['read','photo.read','vendor.create','vendor.update','product.create','product.update','price.create','price.replace','shipment.create','shipment.update','photo.product.upload','photo.shipment.upload'];
// Valid deterministic 640x480 PNG with contrasting synthetic tiles, no real photo.
export function normalPng(){
 const width=640,height=480,data=Buffer.alloc((width*3+1)*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=y*(width*3+1)+1+x*3;data[p]=(x>>5)%2?240:35;data[p+1]=(y>>5)%2?170:70;data[p+2]=(x+y)%256;}
 const crc=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
 const chunk=(type,body)=>{const t=Buffer.from(type),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(body.length);c.writeUInt32BE(crc(Buffer.concat([t,body])));return Buffer.concat([n,t,body,c]);};
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]);
}
export async function verifyScopedPlatform({api,sql,status,employeeToken}){
 const target=new URL(status.API_URL);assert.equal(target.protocol,'http:');assert.ok(['localhost','127.0.0.1'].includes(target.hostname));
 sql(readFileSync(new URL('../../agent/scoped/access.sql',import.meta.url),'utf8'));
 sql("notify pgrst,'reload schema'");
 const password=randomUUID()+randomUUID(),email='dedicated-'+randomUUID()+'@example.invalid';
 const account=await(await api('/auth/v1/admin/users',{method:'POST',body:{email,password,email_confirm:true}})).json();assert.match(account.id,/^[a-f0-9-]{36}$/);
 const uid=account.id;let vendorId,productId,shipmentId;const report={mode:'real-disposable-Supabase',remote_connections:0,employee_profile:false};
 const requestFor=token=>async(path,{method='GET',body,headers={},binary=false}={})=>{
  const response=await api(path,{token,method,headers,ok:false,...(body===undefined?{}:binary?{bytes:body}:{body})});
  const value=binary&&method==='GET'&&response.ok?new Uint8Array(await response.arrayBuffer()):await response.json().catch(()=>null);
  if(!response.ok)throw new ApiError(response.status,value);return value;
 };
 let token;
 try{
  assert.equal(sql(`select count(*) from public.profiles where user_id='${uid}'`).trim(),'0');
  sql(`insert into private.factory_agent_access(user_id,enabled,scopes,approval_reference)values('${uid}',true,ARRAY[${scopes.map(s=>"'"+s+"'").join(',')}],'disposable CI only');`);
  const login=await(await api('/auth/v1/token?grant_type=password',{method:'POST',token:status.ANON_KEY,body:{email,password}})).json();token=login.access_token;assert.ok(token);
  const request=requestFor(token),entry=createScopedExecutor(request,'factory-photos');
  // Wait only for local PostgREST schema cache, not arbitrary service failures.
  for(let n=0;;n++){try{await request('/rest/v1/rpc/factory_agent_status',{method:'POST',body:{}});break}catch(e){if(n===30||e.data?.code!=='PGRST202')throw e;await new Promise(r=>setTimeout(r,100))}}
  const make=(action,data,extra={})=>({action,data,request_id:randomUUID(),...extra});
  const vendor=await entry(make('vendor.create',{short_name:'SCOPED_'+uid.slice(0,8),note:'original'}));vendorId=vendor.record.id;
  const raw=await api('/rest/v1/vendors',{token,method:'POST',body:{short_name:'FORBIDDEN'},ok:false});assert.equal(raw.ok,false);
  const profiles=await request('/rest/v1/profiles?select=user_id');assert.deepEqual(profiles,[]);
  const updated=make('vendor.update',{note:'winner-A'},{id:vendorId,expected_updated_at:vendor.record.updated_at});
  const parallel=await Promise.allSettled([entry(updated),entry({...updated,request_id:randomUUID(),data:{note:'winner-B'}})]);
  assert.equal(parallel.filter(r=>r.status==='fulfilled').length,1);assert.equal(parallel.filter(r=>r.status==='rejected'&&r.reason.data?.code==='40001').length,1);report.concurrent_cas_one_winner=true;
  const day=sql("select (clock_timestamp() at time zone 'Asia/Taipei')::date").trim(),oldDay=sql("select (clock_timestamp() at time zone 'Asia/Taipei')::date-1").trim();
  const product=await entry(make('product.create',{name:'SCOPED_ITEM_'+uid.slice(0,8),vendor_id:vendorId,unit_price:70,unit:'kg',effective_date:oldDay}));productId=product.product.id;
  const before=sql('select count(*) from public.products').trim();
  await assert.rejects(entry(make('product.create',{name:'ROLLBACK',vendor_id:randomUUID(),unit_price:70,unit:'kg',effective_date:oldDay})));assert.equal(sql('select count(*) from public.products').trim(),before);report.product_price_failure_atomic=true;
  sql("alter table public.vendor_prices add constraint scoped_failure check(note is distinct from 'SCOPED_FAIL_AFTER_CLOSE')");
  const replace=make('price.replace',{unit_price:71,effective_date:day},{id:product.price.id,expected_updated_at:product.price.updated_at});
  await assert.rejects(entry({...replace,request_id:randomUUID(),data:{...replace.data,note:'SCOPED_FAIL_AFTER_CLOSE'}}));
  assert.equal(sql(`select end_date is null from public.vendor_prices where id='${product.price.id}'`).trim(),'t');report.price_failure_atomic=true;
  const newer=await entry(replace);assert.equal((await entry(replace)).record.id,newer.record.id);
  assert.equal((await request('/rest/v1/vendor_prices?vendor_id=eq.'+vendorId)).length,2);report.old_price_preserved=true;report.price_replay_one_row=true;
  const shipment=await entry(make('shipment.create',{vendor_id:vendorId,product_id:productId,weight_kg:3,intake_group_label:'SCOPED_INTAKE',received_date:day}));shipmentId=shipment.shipment.id;
  const groupCount=sql('select count(*) from public.intake_groups').trim();
  await assert.rejects(entry(make('shipment.update',{status:'INVALID',intake_group_label:'SCOPED_ROLLBACK'},{id:shipmentId,expected_updated_at:shipment.shipment.updated_at})));
  assert.equal(sql('select count(*) from public.intake_groups').trim(),groupCount);report.group_shipment_failure_atomic=true;
  const shipped=await entry(make('shipment.update',{status:'已出貨'},{id:shipmentId,expected_updated_at:shipment.shipment.updated_at}));assert.equal(Number(shipped.shipment.calculated_amount_snapshot),213);report.shipped_amount=213;
  const image=normalPng(),sha=createHash('sha256').update(image).digest('hex');report.image={width:640,height:480,bytes:image.length,sha256:sha};report.photos={};
  const executablePath=[process.env.TEST_BROWSER_PATH,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].filter(Boolean).find(existsSync);assert.ok(executablePath,'Image decoder browser required');
  const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
  try{const page=await browser.newPage();const size=await page.evaluate(async base64=>{const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));return {width:image.width,height:image.height};},image.toString('base64'));assert.deepEqual(size,{width:640,height:480});report.image.browser_decode=true;}finally{await browser.close()}
  for(const kind of ['product','shipment']){
   const operation={action:'photo.upload',kind,id:kind==='product'?productId:shipmentId,request_id:randomUUID(),content_type:'image/png',image_base64:image.toString('base64'),...(kind==='product'?{previous_storage_path:null}:{})};
   const linked=await entry(operation);assert.equal((await entry(operation)).replayed,true);
   const downloaded=await request('/storage/v1/object/authenticated/factory-photos/'+linked.storage_path,{binary:true});assert.equal(createHash('sha256').update(downloaded).digest('hex'),sha);
   assert.equal(sql(`select count(*) from storage.objects where bucket_id='factory-photos' and name='${linked.storage_path}'`).trim(),'1');
   report.photos[kind]={upload:true,replay:true,private_download:true,objects:1};
  }
  const retiredProductId=randomUUID();
  const retiredProduct={action:'photo.prepare',kind:'product',id:productId,request_id:retiredProductId,sha256:'c'.repeat(64),content_type:'image/png',previous_storage_path:sql(`select reference_photo_path from public.products where id='${productId}'`).trim()};
  const retiredStage=await request('/rest/v1/rpc/factory_agent_execute',{method:'POST',body:{p_operation:retiredProduct}});
  await request('/rest/v1/rpc/factory_agent_cancel_photo',{method:'POST',body:{p_request_id:retiredProductId}});
  const legacyProduct=await api('/rest/v1/products?id=eq.'+productId,{token:employeeToken,method:'PATCH',body:{reference_photo_path:retiredStage.storage_path},ok:false});
  assert.equal(legacyProduct.ok,false);assert.equal((await legacyProduct.json()).code,'22023');report.legacy_product_retired_path_denied=true;
  // Revoke between real Storage upload and DB link; the shared entry must
  // refuse the commit, retire the owned stage and remove its unlinked object.
  let revoked=false;const failingRequest=async(path,opts)=>{const result=await request(path,opts);if(!revoked&&opts?.method==='POST'&&path.startsWith('/storage/v1/object/')){revoked=true;sql(`update private.factory_agent_access set enabled=false where user_id='${uid}'`);}return result;};
  const failure=createScopedExecutor(failingRequest,'factory-photos');let failed;
  try{await failure({action:'photo.upload',kind:'shipment',id:shipmentId,request_id:randomUUID(),content_type:'image/png',image_base64:image.toString('base64')});}catch(e){failed=e;}
  assert.equal(revoked,true);assert.equal(failed?.cleanup_pending,false);assert.equal(sql(`select count(*) from storage.objects where name='${failed.storage_path}'`).trim(),'0');
  assert.equal(sql(`select count(*) from public.shipment_photos where shipment_id='${shipmentId}'`).trim(),'1');report.revoke_during_upload_unlinked_object_cleaned=true;
  const legacyPhoto=await api('/rest/v1/shipment_photos',{token:employeeToken,method:'POST',body:{shipment_id:shipmentId,storage_path:failed.storage_path},ok:false});assert.equal(legacyPhoto.ok,false);assert.equal((await legacyPhoto.json()).code,'22023');report.legacy_shipment_retired_path_denied=true;
  await assert.rejects(entry(updated),e=>e.data?.code==='42501');
  await assert.rejects(request('/storage/v1/object/factory-photos/shipments/forbidden.png',{method:'POST',binary:true,body:image}));
  await assert.rejects(request('/rest/v1/rpc/import_vendor_workbook',{method:'POST',body:{p_rows:[]}}),e=>e.data?.code==='42501');report.revoked_write_and_replay_denied=true;
  sql(`update private.factory_agent_access set enabled=true,scopes=ARRAY['read','photo.read'] where user_id='${uid}'`);
  await assert.rejects(entry(make('vendor.update',{note:'forbidden'},{id:vendorId,expected_updated_at:vendor.record.updated_at})),e=>e.data?.code==='42501');report.readonly_scope_cannot_write=true;
  report.completed_at=new Date().toISOString();console.log('SCOPED REAL PLATFORM PASS '+JSON.stringify(report));
  const directory=resolve('tests/tmp/scoped-platform');mkdirSync(directory,{recursive:true});writeFileSync(resolve(directory,'receipt.json'),JSON.stringify(report,null,2)+'\n');
 }finally{
  // Only the disposable platform initialized by full-platform.mjs reaches here.
  const objects=sql(`select path from private.factory_agent_photos where user_id='${uid}'`).trim().split('\n').filter(Boolean);
  if(objects.length)await api('/storage/v1/object/factory-photos',{method:'DELETE',body:{prefixes:objects}});
  sql(`delete from private.factory_agent_requests where user_id='${uid}';delete from private.factory_agent_photos where user_id='${uid}';delete from private.factory_agent_access where user_id='${uid}';`);
  if(shipmentId)sql(`delete from public.shipment_photos where shipment_id='${shipmentId}';delete from public.shipments where id='${shipmentId}';`);
  if(productId)sql(`delete from public.vendor_prices where product_id='${productId}';delete from public.products where id='${productId}';`);
  if(vendorId)sql(`delete from public.intake_groups where vendor_name='SCOPED_${uid.slice(0,8)}';delete from public.vendors where id='${vendorId}';`);
  sql('alter table public.vendor_prices drop constraint if exists scoped_failure');
  if(token)await api('/auth/v1/logout?scope=global',{token,method:'POST'});
  await api('/auth/v1/admin/users/'+uid,{method:'DELETE'});
 }
}
