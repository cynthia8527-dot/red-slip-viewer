import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {root,folder,ids,entry,read,openUI,save} from './platform-test.mjs';
const stateFile=resolve(folder,'receipt.json');let state,ui,stage='load-receipt';
try{state=JSON.parse(await readFile(stateFile,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error;state={project_id:'zfcsuxihpakrsohvcwlr',run_id:randomUUID(),vendor_id:ids.vendor,product_id:ids.product,shipment_id:ids.shipment,operations:{},created_at:new Date().toISOString()};await save(stateFile,state)}
assert.equal(state.project_id,'zfcsuxihpakrsohvcwlr');assert.equal(state.vendor_id,ids.vendor);assert.equal(state.shipment_id,ids.shipment);
const marker='AGENTWRITE_'+state.run_id.slice(0,8),persist=()=>save(stateFile,state),same=(r,d)=>Object.entries(d).every(([k,v])=>r[k]===v);
async function update(name,entity,id,data){
 const current=await read(entity,id);
 if(same(current,data))return current;
 let op=state.operations[name];
 if(!op){op={action:entity==='vendors'?'vendor.update':'shipment.update',id,expected_updated_at:current.updated_at,request_id:randomUUID(),data};state.operations[name]=op;await persist()}
 assert.equal(op.id,id);assert.deepEqual(op.data,data);
 await entry(name,op);const after=await read(entity,id);assert.ok(same(after,data),name+' not read back');return after;
}
async function calculator(){const page=await ui.page('calculator');await page.locator('#vendorSearch').fill('AGENTTEST_824367dc');await page.locator('[data-vendor-id="'+ids.vendor+'"]').click();await page.locator('#productSearch').fill('AGENTITEM_824367dc');await page.locator('#grid .card').filter({hasText:'AGENTITEM_824367dc'}).locator('button[data-detail]').click();assert.equal(await page.locator('#dName').innerText(),'AGENTITEM_824367dc');return page}
async function board(shipped){const page=await ui.page('board');await page.locator('#appMain').waitFor({state:'visible'});await page.locator('#syncText').filter({hasText:'已同步'}).waitFor();if(shipped){await page.locator('[data-tab="shipped"]').click();await page.locator('#allShipDates').click()}await page.locator('#search').fill('AGENTTEST_824367dc');await page.locator('#tbody [data-edit="'+ids.shipment+'"]').waitFor();return page}
try{
 stage='read-retained-identities';const vendor=await read('vendors',ids.vendor),shipment=await read('shipments',ids.shipment);assert.equal(vendor.short_name,'AGENTTEST_824367dc');assert.equal(shipment.vendor_id,ids.vendor);assert.equal(shipment.product_id,ids.product);
 if(state.completed_at){assert.equal(vendor.note,state.original_vendor_note);assert.equal(shipment.status,state.original_shipment.status);assert.equal(shipment.note,state.original_shipment.note);console.log(JSON.stringify({status:'already-completed-and-state-rechecked',receipt_file:stateFile}));process.exit(0)}
 if(!Object.hasOwn(state,'original_vendor_note')){state.original_vendor_note=vendor.note;state.original_shipment={status:shipment.status,note:shipment.note};assert.equal(shipment.status,'未開始');await persist()}
 stage='real-sdk-and-original-pages';ui=await openUI();
 if(!state.vendor_page_verified){
  stage='vendor-update';await update('vendor-note-write','vendors',ids.vendor,{note:marker});state.vendor_update_confirmed=true;await persist();
  stage='original-vendors-page';const page=await ui.page('vendors');await page.locator('#search').fill('AGENTTEST_824367dc');await page.locator('#grid [data-id="'+ids.vendor+'"]').click();await page.locator('#detail').filter({hasText:marker}).waitFor();await page.locator('#detailDialog').screenshot({path:resolve(folder,'vendor-modified.png')});state.vendor_page_verified=true;await persist();await page.close();
 }
 if(!state.vendor_restored){stage='restore-vendor-note';await update('vendor-note-restore','vendors',ids.vendor,{note:state.original_vendor_note});state.vendor_restored=true;await persist()}
 if(!state.price_new_id){
  stage='price-replace-with-history';let op=state.operations['price-replace'];
  if(!op){const old=await read('vendor_prices',ids.price);assert.equal(old.vendor_id,ids.vendor);assert.equal(old.product_id,ids.product);assert.equal(Number(old.unit_price),70);assert.equal(old.unit,'kg');assert.equal(old.effective_date,'2026-12-08');assert.equal(old.end_date,null);state.old_price=old;op={action:'price.replace',id:old.id,expected_updated_at:old.updated_at,request_id:randomUUID(),data:{unit_price:71,unit:'kg',effective_date:'2026-12-09',note:marker}};state.operations['price-replace']=op;await persist()}
  const first=await entry('price-replace',op);assert.ok(first.record?.id);state.price_new_id=first.record.id;await persist();
 }
 if(!state.price_replay_confirmed){const replay=await entry('price-replace',state.operations['price-replace']);assert.equal(replay.record.id,state.price_new_id);assert.equal(replay.replayed,true);state.price_replay_confirmed=true;await persist()}
 const oldPrice=await read('vendor_prices',ids.price),newPrice=await read('vendor_prices',state.price_new_id);assert.equal(oldPrice.end_date,'2026-12-08');assert.equal(Number(oldPrice.unit_price),70);assert.equal(newPrice.effective_date,'2026-12-09');assert.equal(newPrice.unit,'kg');assert.equal(Number(newPrice.unit_price),71);assert.equal(newPrice.note,marker);
 if(!state.price_page_verified){stage='original-price-history-page';const page=await calculator();const history=await page.locator('#dPriceHistory').innerText();assert.ok(history.includes('2026-12-08')&&history.includes('2026-12-09'),history);assert.match(history,/70/);assert.match(history,/71/);assert.match(await page.locator('#dPrice').innerText(),/71.*kg/);await page.locator('#detailDialog').screenshot({path:resolve(folder,'price-history.png')});state.price_page_verified=true;state.price_terms={old_id:ids.price,old_price:70,old_effective_date:oldPrice.effective_date,old_end_date:oldPrice.end_date,new_id:state.price_new_id,new_price:71,new_effective_date:newPrice.effective_date,unit:newPrice.unit};await persist();await page.close()}
 if(!state.progress_page_verified){
  stage='shipment-progress-update';await update('shipment-progress','shipments',ids.shipment,{status:'處理中',note:marker});state.progress_update_confirmed=true;await persist();
  stage='original-progress-board';const page=await board(false);await page.locator('#tbody [data-edit="'+ids.shipment+'"]').click();assert.equal(await page.locator('#eStatus').inputValue(),'處理中');assert.equal(await page.locator('#eNote').inputValue(),marker);await page.locator('#modal').screenshot({path:resolve(folder,'shipment-progress.png')});state.progress_page_verified=true;await persist();await page.close();
 }
 if(!state.shipped_page_verified){
  stage='shipment-shipped-update';const shipped=await update('shipment-shipped','shipments',ids.shipment,{status:'已出貨',note:marker});assert.equal(Number(shipped.unit_price_snapshot),71);assert.equal(shipped.unit_snapshot,'kg');assert.equal(Number(shipped.calculated_amount_snapshot),213);state.shipped_snapshot={unit_price:Number(shipped.unit_price_snapshot),unit:shipped.unit_snapshot,weight_kg:Number(shipped.weight_kg),amount:Number(shipped.calculated_amount_snapshot),shipped_at:shipped.shipped_at};await persist();
  stage='original-outgoing-board';const page=await board(true);const row=page.locator('#tbody tr:has([data-edit="'+ids.shipment+'"])');assert.match(await row.innerText(),/NT\$\s*213/);await page.locator('#tbody [data-edit="'+ids.shipment+'"]').click();assert.equal(await page.locator('#eStatus').inputValue(),'已出貨');await page.locator('#modal').screenshot({path:resolve(folder,'shipment-shipped.png')});state.shipped_page_verified=true;await persist();await page.close();
 }
 if(!state.shipment_restored){stage='restore-original-shipment';const restored=await update('shipment-restore','shipments',ids.shipment,state.original_shipment);assert.equal(restored.unit_price_snapshot,null);assert.equal(restored.calculated_amount_snapshot,null);state.shipment_restored=true;await persist()}
 for(const key of ['vendor_page_verified','vendor_restored','price_replay_confirmed','price_page_verified','progress_page_verified','shipped_page_verified','shipment_restored'])assert.equal(state[key],true,key);
 stage='final-state-readback';const finalVendor=await read('vendors',ids.vendor),finalShipment=await read('shipments',ids.shipment);assert.equal(finalVendor.note,state.original_vendor_note);assert.ok(same(finalShipment,state.original_shipment));assert.equal(ui.counts().mainRequests,0);state.network=ui.counts();state.completed_at=new Date().toISOString();delete state.failure_stage;delete state.last_failure_at;await persist();
 console.log(JSON.stringify({status:'passed',project_id:state.project_id,vendor_update_and_original_page:true,vendor_restored:state.vendor_restored,price_history_and_original_page:true,price_replay_confirmed:state.price_replay_confirmed,price_terms:state.price_terms,shipment_progress_and_original_page:true,outgoing_and_original_page:true,shipped_snapshot:state.shipped_snapshot,shipment_restored:state.shipment_restored,network:state.network,receipt_file:stateFile}));
}catch(error){state.failure_stage=stage;state.last_failure_at=new Date().toISOString();await persist();console.error(JSON.stringify({status:'failed',stage,message:String(error.message).replace(/https?:\/\/\S+/g,'<URL>').replace(/eyJ[A-Za-z0-9_.-]+/g,'<REDACTED>').slice(0,500),receipt_file:stateFile}));process.exitCode=1}
finally{await ui?.close()}