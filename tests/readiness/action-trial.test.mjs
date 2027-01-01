import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {randomUUID} from 'node:crypto';
import {rebuild} from '../rebuild/replay.mjs';
const read=p=>readFile(new URL('../../'+p,import.meta.url),'utf8');
test('exact TEST manifests permit only new trial records and preserve spent note guard and resting scopes',async()=>{
 const db=await rebuild(),uid='955fcdd0-40e6-4d9a-b4f6-ac5d11e9ade0',original=randomUUID(),unrelated=randomUUID();
 const asUser=async(sql,args=[])=>{await db.exec('begin;set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[uid]);try{const r=await db.query(sql,args);await db.exec('commit');return r;}catch(e){await db.exec('rollback');throw e;}};
 const invoke=async op=>(await asUser('select public.factory_agent_execute($1::jsonb) result',[JSON.stringify(op)])).rows[0].result;
 const permit=async op=>db.query('insert into private.factory_action_trial_permits values($1,$2,$3)',[uid,op.request_id,JSON.stringify(op)]);
 const make=(action,data,extra={})=>({action,request_id:randomUUID(),data,...extra});
 try{
  await db.exec("update storage.buckets set id='factory-photos-test',name='factory-photos-test' where id='factory-photos'");
  await db.exec(await read('tests/cloud/test_project_guard.sql'));await db.exec(await read('agent/scoped/hosted-test/access.test.sql'));await db.exec(await read('agent/scoped/hosted-test/note-trial.sql'));
  await db.query('insert into auth.users(id,email)values($1,$2)',[uid,'synthetic@example.invalid']);
  await db.query("insert into public.vendors(id,short_name,note)values($1,'AGENTTEST_ORIGINAL','original'),($2,'UNRELATED_TEST_RECORD','untouched')",[original,unrelated]);
  await db.query("insert into private.factory_note_trial_limits(user_id,vendor_id,original_note,trial_note,phase,approval_reference)values($1,$2,'original','spent','restored','prior synthetic note trial')",[uid,original]);
  await db.query("insert into private.factory_agent_access values($1,false,ARRAY['vendor.update'],'prior synthetic note trial')",[uid]);
  await db.exec(await read('agent/scoped/hosted-test/action-trial.sql'));
  assert.equal((await db.query("select has_function_privilege('authenticated','private.factory_action_trial_base(jsonb)','execute') allowed")).rows[0].allowed,false);
  await db.query("insert into private.factory_action_trial_runs values($1,true,'AGENTACTION_12345678',clock_timestamp()+interval '1 hour','isolated test only')",[uid]);
  await db.query('update private.factory_agent_access set enabled=true where user_id=$1',[uid]);
  const create=make('vendor.create',{short_name:'AGENTACTION_12345678:vendor',note:'first'});
  await assert.rejects(invoke(create),e=>e.code==='42501');await permit(create);
  const v=(await invoke(create)).record;assert.ok(v.id);assert.equal((await invoke(create)).replayed,true);
  assert.deepEqual((await db.query('select scopes from private.factory_agent_access where user_id=$1',[uid])).rows[0].scopes,['vendor.update']);
  assert.equal((await db.query('select count(*) n from private.factory_action_trial_context')).rows[0].n,0);
  await assert.rejects(invoke({...create,data:{short_name:'AGENTACTION_12345678:altered'}}),e=>e.code==='42501');
  for(const target of [original,unrelated]){const bad=make('vendor.update',{note:'forbidden'},{id:target,expected_updated_at:'2000-01-01T00:00:00Z'});await permit(bad);await assert.rejects(invoke(bad),e=>e.code==='42501');}
  const edit=make('vendor.update',{note:'second'},{id:v.id,expected_updated_at:v.updated_at});await permit(edit);const edited=(await invoke(edit)).record;assert.equal(edited.note,'second');
  await db.exec("alter table public.vendors add constraint injected_action_failure check(note is distinct from 'FAIL_AFTER_CONTEXT')");
  const failing=make('vendor.update',{note:'FAIL_AFTER_CONTEXT'},{id:v.id,expected_updated_at:edited.updated_at});await permit(failing);await assert.rejects(invoke(failing),e=>e.code==='23514');
  assert.equal((await db.query('select note from public.vendors where id=$1',[v.id])).rows[0].note,'second');
  assert.deepEqual((await db.query('select scopes from private.factory_agent_access where user_id=$1',[uid])).rows[0].scopes,['vendor.update']);assert.equal((await db.query('select count(*) n from private.factory_action_trial_context')).rows[0].n,0);
  assert.equal((await db.query('select count(*) n from private.factory_agent_requests where request_id=$1',[failing.request_id])).rows[0].n,0);
  await assert.rejects(db.query('update private.factory_action_trial_permits set operation=$2 where request_id=$1',[create.request_id,JSON.stringify({...create,data:{short_name:'changed'}})]),e=>e.code==='23514');
  const day='2026-12-01';const product=make('product.create',{name:'AGENTACTION_12345678:item',vendor_id:v.id,unit_price:70,unit:'kg',effective_date:day});await permit(product);const p=await invoke(product);assert.ok(p.product.id&&p.price.id);
  const replacement=make('price.replace',{unit_price:71,effective_date:'2026-12-02'},{id:p.price.id,expected_updated_at:p.price.updated_at});await permit(replacement);const price=(await invoke(replacement)).record;assert.equal(Number(price.unit_price),71);
  assert.equal((await db.query('select end_date::text d from public.vendor_prices where id=$1',[p.price.id])).rows[0].d,'2026-12-01');
  const shipment=make('shipment.create',{vendor_id:v.id,product_id:p.product.id,weight_kg:3,note:'new intake'});await permit(shipment);const s=(await invoke(shipment)).shipment;
  const ship=make('shipment.update',{status:'已出貨',note:'sent'},{id:s.id,expected_updated_at:s.updated_at});await permit(ship);assert.equal(Number((await invoke(ship)).shipment.calculated_amount_snapshot),213);
  for(const kind of ['product','shipment']){
   const photo={action:'photo.upload',request_id:randomUUID(),kind,id:kind==='product'?p.product.id:s.id,sha256:'a'.repeat(64),content_type:'image/png',...(kind==='product'?{previous_storage_path:null}:{})};await permit(photo);
   const stage=await invoke({...photo,action:'photo.prepare'});await asUser('insert into storage.objects(bucket_id,name)values($1,$2)',['factory-photos-test',stage.storage_path]);
   await assert.rejects(invoke({...photo,sha256:'b'.repeat(64)}),e=>e.code==='42501');
   const linked=await invoke(photo);assert.ok(linked.storage_path);assert.equal((await invoke(photo)).replayed,true);
   assert.equal((await asUser('select id from storage.objects where name=$1',[linked.storage_path])).rows.length,1);
  }
  assert.equal((await asUser('select id from public.vendors order by id')).rows.length,2,'only original synthetic note vendor plus new owned vendor are visible');
  await assert.rejects(db.query("update private.factory_agent_access set scopes=ARRAY['read','vendor.create'] where user_id=$1",[uid]),e=>e.code==='23514');
  await assert.rejects(asUser('insert into private.factory_action_trial_objects values($1,$2,$3)',[uid,'vendors',unrelated]),e=>e.code==='42501');
  assert.equal((await asUser("update public.vendors set note='raw forbidden' where id=$1 returning id",[v.id])).rows.length,0);
  await db.query('update private.factory_action_trial_runs set expires_at=clock_timestamp()-interval \'1 second\' where user_id=$1',[uid]);await assert.rejects(invoke(create),e=>e.code==='42501');
  await db.query('update private.factory_action_trial_runs set enabled=false where user_id=$1',[uid]);await db.query('update private.factory_agent_access set enabled=false where user_id=$1',[uid]);
  await assert.rejects(invoke(edit),e=>e.code==='42501');
  assert.equal((await db.query('select phase from private.factory_note_trial_limits where user_id=$1',[uid])).rows[0].phase,'restored');
  assert.equal((await db.query('select note from public.vendors where id=$1',[original])).rows[0].note,'original');
  assert.equal((await db.query('select note from public.vendors where id=$1',[unrelated])).rows[0].note,'untouched');
  assert.deepEqual((await db.query('select scopes from private.factory_agent_access where user_id=$1',[uid])).rows[0].scopes,['vendor.update']);
 }finally{await db.close();}
});
