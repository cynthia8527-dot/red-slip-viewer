import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
export async function exercisePending({tool,inspect,checkpoint=async()=>{},image,photo}){
 const profile=await tool('factory_profile',{});assert.equal(profile.identity_mode,'dedicated-scoped');assert.ok(profile.user_id);assert.ok(profile.scopes.includes('read'));
 const op=(action,data,extra={})=>({action,data,request_id:randomUUID(),...extra});
 const exec=operation=>{if(operation.action==='photo.upload'&&photo){const {image_base64,...metadata}=operation;return tool('factory_photo_upload',{operation:metadata,photo});}return tool('factory_operation',{operation});};
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const tomorrow=new Date(new Date(date+'T00:00:00Z').getTime()+86400000).toISOString().slice(0,10);
 const vendor=(await exec(op('vendor.create',{short_name:'HEADLESS_SYNTHETIC',note:'isolated only'}))).record;
 const create=op('product.create',{name:'HEADLESS_PENDING_ITEM',material:'synthetic steel',vendor_id:vendor.id,unit:'kg',process_notes:'await quote'});
 const pending=await exec(create);assert.equal(pending.price_pending,true);assert.equal(pending.price.unit_price,null);assert.equal(pending.price.effective_date,null);
 assert.equal((await exec(create)).product.id,pending.product.id);
 const productId=pending.product.id;
 const photoOp=(kind,id,extra={})=>({action:'photo.upload',kind,id,request_id:randomUUID(),content_type:'image/png',image_base64:image.toString('base64'),...extra});
 const productPhoto=photoOp('product',productId,{previous_storage_path:null});const attached=await exec(productPhoto);
 assert.equal((await exec(productPhoto)).storage_path,attached.storage_path);assert.equal((await exec(productPhoto)).replayed,true);
 const shipment=(await exec(op('shipment.create',{vendor_id:vendor.id,product_id:productId,weight_kg:2,status:'已出貨',intake_group_label:'HEADLESS_PENDING',received_date:date}))).shipment;
 assert.equal(shipment.unit_price_snapshot,null);assert.equal(shipment.calculated_amount_snapshot,null);
 const month=await tool('factory_month',{year:Number(date.slice(0,4)),month:Number(date.slice(5,7))});
 assert.equal(month.pending_count,1);assert.equal(month.page_known_amount,null);assert.equal(month.amount_complete,false);
 const fixtures={vendor_id:vendor.id,product_id:productId,shipment_id:shipment.id,date};
 await checkpoint('pending',fixtures);
 const first=await exec(op('price.create',{vendor_id:vendor.id,product_id:productId,unit_price:45.5,unit:'kg',effective_date:date,note:'first confirmed quotation'}));
 const replacement=await exec(op('price.replace',{unit_price:46,effective_date:tomorrow},{id:first.record.id,expected_updated_at:first.record.updated_at}));
 const before=await inspect('vendor_prices');assert.equal(before.filter(p=>p.product_id===productId).length,3);
 const old=before.find(p=>p.id===first.record.id);assert.equal(old.end_date,date);assert.equal(old.unit,'kg');assert.equal(replacement.record.unit,'kg');assert.equal(replacement.record.effective_date,tomorrow);
 const current=(await exec({action:'read',entity:'products',id:productId})).record;
 const metadata=op('product.update',{process_notes:'additional image/text; price omitted'},{id:productId,expected_updated_at:current.updated_at});
 await exec(metadata);assert.equal((await exec(metadata)).replayed,true);
 const shipmentPhoto=photoOp('shipment',shipment.id);const linkedShipment=await exec(shipmentPhoto);assert.equal((await exec(shipmentPhoto)).replayed,true);
 assert.deepEqual(await inspect('vendor_prices'),before,'omitted price fields/photo do not mutate any current/history price');
 for(const [kind,id,photo_id] of [['product',productId],['shipment',shipment.id,linkedShipment.photo.id]]){
  const downloaded=await exec({action:'photo.read',kind,id,...(photo_id?{photo_id}:{})});
  assert.equal(downloaded.sha256,createHash('sha256').update(image).digest('hex'));assert.deepEqual(Buffer.from(downloaded.image_base64,'base64'),image);
 }
 assert.equal((await exec({action:'read',entity:'products',id:productId})).record.reference_photo_path,attached.storage_path,'original product image unchanged');
 assert.equal((await inspect('products')).filter(p=>p.id===productId).length,1);
 assert.equal((await inspect('shipment_photos')).filter(p=>p.shipment_id===shipment.id).length,1);
 await checkpoint('priced',fixtures);
 const report={fixtures,unknown_price_is_null:true,unknown_amount_is_null:true,monthly_unknown_excluded:true,price_dates_and_unit_matched:true,metadata_and_photo_preserve_prices:true,product_original_photo_preserved:true,both_photo_replays_no_duplicates:true,both_same_entry_download_hashes_match:true};
 return report;
}
