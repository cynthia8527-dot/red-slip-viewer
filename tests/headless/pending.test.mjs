import test from 'node:test';import assert from 'node:assert/strict';import {readFile,mkdir,writeFile} from 'node:fs/promises';import {randomUUID} from 'node:crypto';
import {rebuild} from '../rebuild/replay.mjs';import {createIsolatedFactoryMcpHandler} from '../../agent/headless/handler.mjs';import {exercisePending} from './exercise.mjs';import {hasKnownPrice,priceLabel} from '../../data/pricing.js';
const scopes=['read','photo.read','vendor.create','vendor.update','product.create','product.update','price.create','price.replace','shipment.create','shipment.update','photo.product.upload','photo.shipment.upload'];
test('unpriced item roundtrip through isolated MCP, PostgreSQL RLS and staged-photo adapter',async()=>{
 const db=await rebuild(),uid=randomUUID(),base='http://127.0.0.1:54321',store=new Map();let calls=0;
 const asUser=async(sql,args=[])=>{await db.exec('begin;set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[uid]);try{const r=await db.query(sql,args);await db.exec('commit');return r;}catch(e){await db.exec('rollback');throw e;}};
 const rows=async t=>(await db.query('select to_jsonb(t) record from public.'+t+' t order by id')).rows.map(x=>x.record);
 const respond=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json'}});
 const fetchImpl=async(url,options={})=>{
  calls++;const u=new URL(url);assert.equal(u.origin,base);const path=u.pathname,body=options.body&&!ArrayBuffer.isView(options.body)?JSON.parse(options.body):options.body;
  try{
   if(path==='/auth/v1/user')return respond({id:uid});
   if(path==='/rest/v1/profiles')return respond([]);
   if(path.startsWith('/rest/v1/rpc/')){const name=path.split('/').at(-1);assert.ok(['factory_agent_status','factory_agent_execute','factory_agent_cancel_photo'].includes(name));const values=name==='factory_agent_execute'?[JSON.stringify(body.p_operation)]:name==='factory_agent_cancel_photo'?[body.p_request_id]:[];return respond((await asUser('select public.'+name+'('+values.map((_,i)=>'$'+(i+1)+(name==='factory_agent_execute'?'::jsonb':'')).join(',')+') r',values)).rows[0].r);}
   if(path.startsWith('/rest/v1/')){const table=path.split('/').at(-1);assert.ok(['products','vendor_prices','vendors','shipments','shipment_photos'].includes(table));let records=(await asUser('select to_jsonb(t) r from public.'+table+' t order by id')).rows.map(x=>x.r);for(const [k,v] of u.searchParams){if(['select','order','limit','and'].includes(k))continue;if(v.startsWith('eq.'))records=records.filter(r=>String(r[k])===v.slice(3));if(v.startsWith('gt.'))records=records.filter(r=>r[k]>v.slice(3));if(v==='is.null')records=records.filter(r=>r[k]===null);}const filter=u.searchParams.get('and');if(filter){const m=filter.match(/shipped_at.gte.([^,]+),shipped_at.lt.([^\)]+)/);records=records.filter(r=>Date.parse(r.shipped_at)>=Date.parse(m[1])&&Date.parse(r.shipped_at)<Date.parse(m[2]));}return respond(records.slice(0,Number(u.searchParams.get('limit')||200)));}
   if(path.startsWith('/storage/v1/object/authenticated/factory-photos/')){const p=decodeURIComponent(path.split('/factory-photos/')[1]);const found=(await asUser('select name from storage.objects where bucket_id=$1 and name=$2',['factory-photos',p])).rows.length;if(!found||!store.has(p))return respond({error:'Object not found'},404);return new Response(store.get(p));}
   if(path.startsWith('/storage/v1/object/factory-photos/')){const p=decodeURIComponent(path.split('/factory-photos/')[1]);await asUser('insert into storage.objects(bucket_id,name)values($1,$2)',['factory-photos',p]);store.set(p,Buffer.from(body));return respond({Key:p});}
   throw Error('Unexpected path');
  }catch(e){return respond({code:e.code||'XX000',message:e.message},e.code==='42501'?403:400);}
 };
 try{
  await db.exec(await readFile(new URL('../../agent/scoped/access.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../agent/headless/pending-prices.sql',import.meta.url),'utf8'));
  await db.query('insert into auth.users(id,email)values($1,$2)',[uid,'headless-synthetic@example.invalid']);await db.query('insert into private.factory_agent_access values($1,true,$2,$3)',[uid,scopes,'isolated only']);
  const sourceImage=await readFile(new URL('../../agent/evidence/scoped-normal-640x480.png',import.meta.url));let fileReads=0;const handler=createIsolatedFactoryMcpHandler({base,expectedUserId:uid,publishableKey:'sb_publishable_synthetic',approvalReference:'isolated only',enabled:true,fetchImpl,fileDownloadOrigins:[base],fileFetchImpl:async(url,opts)=>{fileReads++;assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,undefined);return new Response(sourceImage);}});
  const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url'),token=encode({alg:'none'})+'.'+encode({sub:uid,iss:base+'/auth/v1',role:'authenticated'})+'.synthetic';
  const send=async(message,t=token)=>{const r=await handler(new Request(base+'/mcp',{method:'POST',headers:{Authorization:'Bearer '+t},body:JSON.stringify({jsonrpc:'2.0',id:1,...message})}));return {status:r.status,data:await r.json()};};
  const tool=async(name,args)=>{const r=await send({method:'tools/call',params:{name,arguments:args}});assert.equal(r.status,200,JSON.stringify(r.data));const image=r.data.result.content.find(c=>c.type==='image');return {...r.data.result.structuredContent,...(image?{image_base64:image.data}:{})};};
  const report=await exercisePending({tool,inspect:rows,image:sourceImage,photo:{file_id:'file_synthetic',download_url:base+'/original.png',mime_type:'image/png',file_name:'original.png'}});assert.ok(fileReads>=2);
  const productCount=(await rows('products')).length, ledgerBefore=(await db.query('select count(*) n from private.factory_agent_requests')).rows[0].n;
  await db.exec("alter table public.vendor_prices add constraint injected_pending_failure check(note is distinct from 'FAIL_PENDING')");
  const failed=await send({method:'tools/call',params:{name:'factory_operation',arguments:{operation:{action:'product.create',request_id:randomUUID(),data:{name:'MUST_ROLL_BACK',vendor_id:report.fixtures.vendor_id,price_note:'FAIL_PENDING'}}}}});
  assert.equal(failed.status,400);assert.equal((await rows('products')).length,productCount);assert.equal((await db.query('select count(*) n from private.factory_agent_requests')).rows[0].n,ledgerBefore,'failed placeholder rolls back product and request');

  const before=(await rows('products')).length;assert.equal((await send({method:'tools/call',params:{name:'factory_operation',arguments:{operation:{action:'product.delete',request_id:randomUUID()}}}})).status,400);assert.equal((await rows('products')).length,before);
  const other=encode({alg:'none'})+'.'+encode({sub:randomUUID(),iss:base+'/auth/v1',role:'authenticated'})+'.synthetic';const n=calls;assert.equal((await send({method:'tools/list'},other)).status,403);assert.equal(calls,n,'wrong actor rejected before outbound call');
  await db.query('update private.factory_agent_access set enabled=false where user_id=$1',[uid]);assert.equal((await send({method:'tools/list'})).status,403);
  await mkdir('tests/tmp/headless',{recursive:true});await writeFile('tests/tmp/headless/synthetic-receipt.json',JSON.stringify({...report,auth:'synthetic adapter, not actual Auth',database:'PGlite PostgreSQL',storage:'synthetic RLS adapter, not actual Storage',pending_transaction_rollback:true,revocation_denied:true,delete_denied:true,wrong_actor_denied:true,remote_connections:0,completed_at:new Date().toISOString()},null,2));
 }finally{await db.close();}
});
test('unknown price differs from genuine zero',()=>{for(const unit_price of [null,undefined,'',' ',NaN,Infinity,-1]){assert.equal(hasKnownPrice({unit_price}),false);assert.equal(priceLabel({unit_price}),'待補價');}assert.equal(priceLabel({unit_price:0,unit:'件'}),'NT$ 0 / 件');});
