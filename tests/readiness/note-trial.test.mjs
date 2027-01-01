import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {randomUUID} from 'node:crypto';import {rebuild} from '../rebuild/replay.mjs';import {prepareHostedTest} from '../../agent/scoped/hosted-test/prepare.mjs';
test('one-vendor note trial cannot widen scopes, row, field, value or number of writes',async()=>{
 const db=await rebuild(),user=randomUUID(),employee=randomUUID(),target=randomUUID(),other=randomUUID();
 const asUser=async(statement,args=[])=>{await db.exec('begin;set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user]);try{const r=await db.query(statement,args);await db.exec('commit');return r}catch(e){await db.exec('rollback');throw e;}};
 const execute=async op=>(await asUser('select public.factory_agent_execute($1::jsonb) result',[JSON.stringify(op)])).rows[0].result;
 const read=async id=>(await asUser('select to_jsonb(v.*) row from public.vendors v where id=$1',[id])).rows[0]?.row;
 const edit=(v,note,extra={})=>({action:'vendor.update',id:v.id,request_id:randomUUID(),expected_updated_at:v.updated_at,data:{note,...extra}});
 try{
  await db.exec("update storage.buckets set id='factory-photos-test',name='factory-photos-test' where id='factory-photos'");await db.exec(await readFile(new URL('../cloud/test_project_guard.sql',import.meta.url),'utf8'));await db.exec((await prepareHostedTest()).sql);await db.exec(await readFile(new URL('../../agent/scoped/hosted-test/note-trial.sql',import.meta.url),'utf8'));
  for(const id of [user,employee])await db.query('insert into auth.users(id,email)values($1,$2)',[id,id+'@example.invalid']);
  await db.query("insert into public.profiles(user_id,email,role,active)values($1,'staff@example.invalid','staff',true)",[employee]);
  await db.query("insert into public.vendors(id,short_name,note)values($1,'AGENTTEST_note','original'),($2,'AGENTTEST_other','other')",[target,other]);
  await db.query("insert into private.factory_note_trial_limits(user_id,vendor_id,original_note,trial_note,approval_reference)values($1,$2,'original','trial-marker','isolated-only')",[user,target]);
  await assert.rejects(db.query("insert into private.factory_agent_access(user_id,enabled,scopes,approval_reference)values($1,true,ARRAY['read','vendor.update'],'bad')",[user]),e=>e.code==='23514');
  await db.query("insert into private.factory_agent_access(user_id,enabled,scopes,approval_reference)values($1,true,ARRAY['vendor.update'],'isolated-only')",[user]);
  assert.ok(await read(target));assert.equal(await read(other),undefined);
  for(const table of ['products','vendor_prices','shipments','shipment_photos'])assert.equal((await asUser('select count(*)::int n from public.'+table)).rows[0].n,0);
  const original=await read(target),otherRow=(await db.query('select to_jsonb(v.*) row from public.vendors v where id=$1',[other])).rows[0].row;
  await assert.rejects(execute(edit(otherRow,'trial-marker')),e=>e.code==='42501');
  for(const data of [{short_name:'forbidden'},{is_active:false},{invoice_title:'forbidden'}])await assert.rejects(execute({...edit(original,'trial-marker'),data:{note:'trial-marker',...data}}),e=>e.code==='42501');
  await assert.rejects(execute(edit(original,'unapproved value')),e=>e.code==='42501');
  assert.equal((await read(target)).note,'original');
  // A later database failure must roll back the private phase and request ledger too.
  await db.exec("create function public.reject_trial_write() returns trigger language plpgsql as $$begin raise exception using errcode='23514',message='isolated rollback injection'; end$$;create trigger zz_reject_trial_write after update on public.vendors for each row execute function public.reject_trial_write()");
  await assert.rejects(execute(edit(original,'trial-marker')),e=>e.code==='23514');
  assert.equal((await read(target)).note,'original');
  assert.equal((await db.query('select phase from private.factory_note_trial_limits where user_id=$1',[user])).rows[0].phase,'armed');
  assert.equal((await db.query('select count(*)::int n from private.factory_agent_requests')).rows[0].n,0);
  await db.exec('drop trigger zz_reject_trial_write on public.vendors;drop function public.reject_trial_write()');
  const op=edit(original,'trial-marker');await execute(op);assert.equal((await read(target)).note,'trial-marker');assert.equal((await execute(op)).replayed,true);
  const restore=edit(await read(target),'original');await execute(restore);assert.equal((await read(target)).note,'original');assert.equal((await execute(restore)).replayed,true);
  await assert.rejects(execute(edit(await read(target),'trial-marker')),e=>e.code==='42501','third physical write denied even before revocation');
  await assert.rejects(db.query('delete from private.factory_note_trial_limits where user_id=$1',[user]),e=>e.code==='23514');
  await assert.rejects(db.query("update private.factory_agent_access set scopes=ARRAY['vendor.update','photo.product.upload'] where user_id=$1",[user]),e=>e.code==='23514');
  await db.query('update private.factory_agent_access set enabled=false where user_id=$1',[user]);await assert.rejects(execute(op),e=>e.code==='42501');assert.equal(await read(target),undefined);
  assert.equal((await db.query('select note from public.vendors where id=$1',[target])).rows[0].note,'original');assert.equal((await db.query('select note from public.vendors where id=$1',[other])).rows[0].note,'other');
  assert.equal((await db.query('select count(*)::int n from public.profiles')).rows[0].n,1);
 }finally{await db.close()}
});
