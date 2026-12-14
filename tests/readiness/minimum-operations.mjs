import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Adapter accepts only an already isolated DB; hosted enrollment is never done here.
export async function minimumOperations({sql,uid,entry,image}) {
 const rows=async text=>JSON.parse((await sql('select coalesce(jsonb_agg(q),\'[]\'::jsonb) from ('+text+') q')).trim());
 const grant=async scopes=>sql(`update private.factory_agent_access set enabled=true,scopes=ARRAY[${scopes.map(s=>"'"+s+"'").join(',')}]::text[] where user_id='${uid}'`);
 const op=(action,data,extra={})=>({action,data,request_id:randomUUID(),...extra});
 const report={cases:[],scope_removal_replay_denials:0};
 async function only(scope,operation){
  console.log('MINIMUM SCOPE '+scope);
  await grant([scope]);
  const count=async()=>Number((await sql(`select count(*) from private.factory_agent_requests where user_id='${uid}'`)).trim());
  const before=await count();
  await assert.rejects(entry(op(scope==='vendor.create'?'shipment.create':'vendor.create',{})),e=>(e.data?.code||e.code)==='42501');
  assert.equal(await count(),before,'cross-scope denial leaves no request');
  const result=await entry(operation);
  await grant([]);
  await assert.rejects(entry(operation),e=>(e.data?.code||e.code)==='42501');
  report.scope_removal_replay_denials++;
  report.cases.push({scope,only_one_scope:true,cross_scope_denied:true,scope_removal_replay_denied:true});
  return result;
 }
 const day=(await sql("select ((clock_timestamp() at time zone 'Asia/Taipei')::date)::text")).trim();
 const old=(await sql("select ((clock_timestamp() at time zone 'Asia/Taipei')::date-1)::text")).trim();
 let vendor=(await only('vendor.create',op('vendor.create',{short_name:'MINIMUM_SYNTHETIC',note:'before'}))).record;
 vendor=(await only('vendor.update',op('vendor.update',{note:'MINIMUM_ENTRY_UI_READBACK'},{id:vendor.id,expected_updated_at:vendor.updated_at}))).record;
 const created=await only('product.create',op('product.create',{name:'MINIMUM_ITEM',vendor_id:vendor.id,unit_price:70,unit:'kg',effective_date:old}));
 let product=(await only('product.update',op('product.update',{material:'SYNTHETIC_STEEL'},{id:created.product.id,expected_updated_at:created.product.updated_at}))).record;
 const replacement=(await only('price.replace',op('price.replace',{unit_price:71,effective_date:day},{id:created.price.id,expected_updated_at:created.price.updated_at}))).record;
 const secondary=randomUUID();
 await sql(`insert into public.vendors(id,short_name)values('${secondary}','MINIMUM_SECONDARY_FIXTURE')`);
 await only('price.create',op('price.create',{vendor_id:secondary,product_id:product.id,unit_price:80,unit:'kg',effective_date:day}));
 const history=await rows(`select id,unit_price,unit,effective_date,end_date from public.vendor_prices where vendor_id='${vendor.id}' order by effective_date`);
 assert.equal(history.length,2);assert.equal(Number(history[0].unit_price),70);assert.ok(history[0].end_date);assert.equal(Number(history[1].unit_price),71);assert.equal(history[1].id,replacement.id);report.old_price_preserved=true;
 let shipment=(await only('shipment.create',op('shipment.create',{vendor_id:vendor.id,product_id:product.id,weight_kg:3,intake_group_label:'MINIMUM_INTAKE',received_date:day}))).shipment;
 shipment=(await only('shipment.update',op('shipment.update',{status:'已出貨',note:'MINIMUM_SHIPMENT_READBACK'},{id:shipment.id,expected_updated_at:shipment.updated_at}))).shipment;
 assert.equal(Number(shipment.calculated_amount_snapshot),213);
 const photos={};
 for(const kind of ['product','shipment']) {
  const operation={action:'photo.upload',kind,id:kind==='product'?product.id:shipment.id,request_id:randomUUID(),content_type:'image/png',image_base64:image.toString('base64'),...(kind==='product'?{previous_storage_path:null}:{})};
  photos[kind]=(await only('photo.'+kind+'.upload',operation)).storage_path;
 }
 await grant(['read']);
 await assert.rejects(entry(op('vendor.update',{note:'forbidden'},{id:vendor.id,expected_updated_at:vendor.updated_at})),e=>(e.data?.code||e.code)==='42501');
 await sql(`update private.factory_agent_access set enabled=false where user_id='${uid}'`);
 report.disabled_final=true;
 report.fixtures={vendor_id:vendor.id,product_id:product.id,shipment_id:shipment.id,photos};
 return report;
}
