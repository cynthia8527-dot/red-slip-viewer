import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {randomUUID} from 'node:crypto';
import {rebuild} from '../rebuild/replay.mjs';import {minimumOperations} from './minimum-operations.mjs';
import {createScopedExecutor} from '../../agent/scoped/client.mjs';
test('each operation succeeds with its single server scope and cannot replay after scope removal',async()=>{
 const db=await rebuild(),uid=randomUUID();
 const sql=async text=>{const r=await db.query(text);if(!r.rows.length)return '';const values=r.rows.map(row=>Object.values(row)[0]);return values.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join('\n');};
 try {
  await db.exec(await readFile(new URL('../../agent/scoped/access.sql',import.meta.url),'utf8'));
  await db.query('insert into auth.users(id,email)values($1,$2)',[uid,'synthetic@example.invalid']);
  await db.query("insert into private.factory_agent_access values($1,false,'{}','isolated minimum-scopes test')",[uid]);
  const bytes=new Map();
  const request=async(path,{method='GET',body}={})=>{
   await db.exec('begin;set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[uid]);
   try {let result;
    if(path==='/rest/v1/rpc/factory_agent_execute')result=(await db.query('select public.factory_agent_execute($1::jsonb) result',[JSON.stringify(body.p_operation)])).rows[0].result;
    else if(path.startsWith('/storage/v1/object/authenticated/')&&method==='GET'){
     const name=path.slice('/storage/v1/object/authenticated/factory-photos/'.length);
     if(!(await db.query('select id from storage.objects where bucket_id=$1 and name=$2',['factory-photos',name])).rows.length)throw Object.assign(Error('not found'),{status:404,data:{error:'not_found'}});
     result=bytes.get(name);
    }
    else if(path.startsWith('/storage/v1/object/')&&method==='POST'){const name=path.slice('/storage/v1/object/factory-photos/'.length);await db.query('insert into storage.objects(bucket_id,name)values($1,$2)',['factory-photos',name]);bytes.set(name,body);result={};}
    else throw Error('Unexpected isolated path');
    await db.exec('commit');return result;
   }catch(error){await db.exec('rollback');throw error;}
  };
  const report=await minimumOperations({sql,uid,entry:createScopedExecutor(request,'factory-photos'),image:await readFile(new URL('../../agent/evidence/scoped-normal-640x480.png',import.meta.url))});
  assert.equal(report.cases.length,10);assert.equal(report.scope_removal_replay_denials,10);assert.equal(report.disabled_final,true);
  assert.equal((await db.query('select count(*) n from public.profiles where user_id=$1',[uid])).rows[0].n,0);
 }finally{await db.close();}
});
