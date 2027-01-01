import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {rebuild} from './rebuild/replay.mjs';
import {platform,userId as reader} from './longevity/local-platform.mjs';
const sql=await readFile(new URL('../agent/readonly/access.sql',import.meta.url),'utf8');
const rollback=await readFile(new URL('../agent/readonly/rollback.sql',import.meta.url),'utf8');

test('dedicated reader is enforced by real RLS, RPC and existing Edge gates, independently of CLI',async()=>{
 const db=await rebuild(); const admin=randomUUID(),staff=randomUUID(),inactive=randomUUID(),vendor=randomUUID(),product=randomUUID(),shipment=randomUUID(),photo=randomUUID();
 const policies=async()=>JSON.stringify((await db.query("select schemaname,tablename,policyname,qual,with_check from pg_policies where schemaname in ('public','storage') order by schemaname,tablename,policyname")).rows);
 try{
  for(const id of [reader,admin,staff,inactive])await db.query('insert into auth.users(id,email)values($1,$2)',[id,id+'@example.invalid']);
  for(const [id,role,active]of [[admin,'admin',true],[staff,'staff',true],[inactive,'staff',false]])await db.query('insert into public.profiles(user_id,email,role,active)values($1,$2,$3,$4)',[id,id+'@example.invalid',role,active]);
  await db.query("insert into public.vendors(id,short_name)values($1,'Synthetic readonly vendor')",[vendor]);
  await db.query("insert into public.products(id,name)values($1,'Synthetic readonly product')",[product]);
  await db.query("insert into public.vendor_prices(vendor_name,vendor_id,product_id,unit_price,unit,effective_date)values('Synthetic readonly vendor',$1,$2,3,'kg','2026-12-08')",[vendor,product]);
  await db.query("insert into public.shipments(id,vendor_name,item_name,location,status)values($1,'Synthetic readonly vendor','Synthetic readonly product','蘆洲','未開始')",[shipment]);
  await db.query("insert into public.shipment_photos(id,shipment_id,storage_path)values($1,$2,$3)",[photo,shipment,'shipments/'+shipment+'/fixture.png']);
  await db.exec("insert into storage.buckets(id,name,public)values('other-private','other-private',false); insert into storage.objects(bucket_id,name)values('factory-photos','shipments/fixture.png'),('other-private','hidden.png');");
  const before=await policies();
  await db.exec(sql);
  await assert.rejects(db.query('insert into private.factory_readonly_access(user_id,enabled,approval_reference)values($1,true,$2)',[staff,'offline-only']),e=>e.code==='23514');
  await db.query('insert into private.factory_readonly_access(user_id,enabled,approval_reference)values($1,true,$2)',[reader,'offline-only']);
  await assert.rejects(db.query('insert into public.profiles(user_id,email,role,active)values($1,$2,$3,true)',[reader,reader+'@example.invalid','staff']),e=>e.code==='23514');
  const asUser=async(id,statement,args=[])=>{await db.exec('begin; set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[id]);try{return await db.query(statement,args)}finally{await db.exec('rollback')}};
  for(const table of ['vendors','products','vendor_prices','shipments','shipment_photos'])assert.equal((await asUser(reader,'select count(*)::int as n from public.'+table)).rows[0].n,1,table+' readable');
  assert.equal((await asUser(reader,'select count(*)::int as n from storage.objects')).rows[0].n,1);
  assert.equal((await asUser(reader,"select private.is_active_factory_user() as active,private.is_factory_admin() as admin")).rows[0].active,false);
  for(const [table,column]of [['vendors','short_name'],['products','name'],['vendor_prices','vendor_name'],['shipments','note'],['shipment_photos','storage_path']]){
   assert.equal((await asUser(reader,`update public.${table} set ${column}=${column} returning *`)).rows.length,0,table+' update denied');
   assert.equal((await asUser(reader,`delete from public.${table} returning *`)).rows.length,0,table+' delete denied');
  }
  for(const statement of ["insert into public.vendors(short_name)values('FORBIDDEN')","insert into public.products(name)values('FORBIDDEN')","insert into public.shipments(vendor_name,item_name)values('FORBIDDEN','FORBIDDEN')","insert into public.intake_groups(vendor_name,label,received_date)values('FORBIDDEN','FORBIDDEN','2026-12-08')","insert into storage.objects(bucket_id,name)values('factory-photos','shipments/FORBIDDEN.png')"]){await assert.rejects(asUser(reader,statement),e=>e.code==='42501');}
  await assert.rejects(asUser(reader,'insert into private.factory_readonly_access(user_id,enabled,approval_reference)values($1,true,$2)',[reader,'FORBIDDEN']),e=>e.code==='42501');
  await assert.rejects(asUser(reader,"select public.import_vendor_workbook('[]'::jsonb)"),e=>e.code==='42501'&&e.message==='Active administrator required');
  const price=(await db.query('select id from public.vendor_prices')).rows[0].id;
  await assert.rejects(asUser(reader,"select public.replace_vendor_price($1,9,null,'kg',null,'2026-12-09',null)",[price]),e=>e.code==='42501'||(e.code==='P0001'&&e.message==='Admin only'));
  for(const name of ['shipments','product-photos']){
   const edge=platform(db,name);
   for(const method of ['POST','PATCH','DELETE'])assert.equal((await edge.send(method,{id:shipment})).status,name==='shipments'?401:(method==='POST'?403:405),name+' '+method+' rejects missing profile before writes');
  }
  for(const id of [staff,admin])assert.equal((await asUser(id,'select count(*)::int as n from public.shipments')).rows[0].n,1);
  assert.equal((await asUser(staff,'update public.shipments set note=note returning id')).rows.length,1,'staff rights unchanged');
  assert.equal((await asUser(admin,'update public.vendors set short_name=short_name returning id')).rows.length,1,'admin rights unchanged');
  assert.equal((await asUser(inactive,'select count(*)::int as n from public.shipments')).rows[0].n,0);
  await db.query('update private.factory_readonly_access set enabled=false where user_id=$1',[reader]);
  assert.equal((await asUser(reader,'select count(*)::int as n from public.shipments')).rows[0].n,0,'revocation immediate even with same JWT claims');
  assert.equal((await asUser(reader,'select count(*)::int as n from storage.objects')).rows[0].n,0);
  await db.exec(rollback);
  assert.equal(await policies(),before,'rollback restores every original policy unchanged');
 }finally{await db.close()}
});

import {createMainEntry,MAIN_PROJECT,MAIN_URL} from '../agent/test-client.mjs';
import {openReadonlySession} from '../agent/readonly/session.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const token='offline.'+Buffer.from(JSON.stringify({iss:MAIN_URL+'/auth/v1',sub:reader,role:'authenticated'})).toString('base64url')+'.offline';
const activation={enabled:true,identity_mode:'dedicated-readonly',project_id:MAIN_PROJECT,expected_user_id:reader,allowed_actions:['read','photo.read'],authorization_reference:'offline-only'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});

test('main readonly binding reuses existing reads, checks identity and photo association, rejects all mutations',async()=>{
 const product=randomUUID(),shipment=randomUUID(),photo=randomUUID(),calls=[];let profile=[],wrongPhoto=false;
 const fetchImpl=async(url,options)=>{
  const u=new URL(url);assert.equal(u.origin,MAIN_URL);assert.equal(options.method,'GET');calls.push(u.pathname);
  if(u.pathname==='/auth/v1/user')return json({id:reader});
  if(u.pathname==='/rest/v1/profiles')return json(profile);
  if(u.pathname==='/rest/v1/vendors')return json([{id:randomUUID(),short_name:'Synthetic only'}]);
  if(u.pathname==='/rest/v1/products')return json([{id:product,reference_photo_path:'products/'+product+'/fixture.png'}]);
  if(u.pathname==='/rest/v1/shipments')return json([{id:shipment}]);
  if(u.pathname==='/rest/v1/shipment_photos')return json([{id:photo,shipment_id:wrongPhoto?randomUUID():shipment,storage_path:'shipments/'+shipment+'/fixture.png'}]);
  if(u.pathname.startsWith('/storage/v1/object/authenticated/factory-photos/'))return new Response(new Uint8Array([1,2,3]));
  throw new Error('Unexpected mock request');
 };
 const options={projectId:MAIN_PROJECT,publishableKey:'sb_publishable_offline',accessToken:token,activation,fetchImpl};
 assert.throws(()=>createMainEntry({...options,activation:{...activation,allowed_actions:['read','shipment.create']}}),/cannot enable writes/);
 const client=createMainEntry(options);
 assert.equal((await client.execute({action:'read',entity:'vendors',limit:1})).records.length,1);
 for(const op of [{action:'vendor.create',request_id:randomUUID(),data:{short_name:'Forbidden'}},{action:'shipment.update',id:shipment,data:{note:'Forbidden'},expected_updated_at:'now'},{action:'photo.upload',kind:'shipment',id:shipment,request_id:randomUUID(),image_base64:'AA==',content_type:'image/png'}]){
  const before=calls.length;await assert.rejects(client.execute(op),/Action is disabled/);assert.equal(calls.length,before);
 }
 for(const op of [{action:'photo.read',kind:'product',id:product},{action:'photo.read',kind:'shipment',id:shipment,photo_id:photo}])assert.equal((await client.execute(op)).bytes.length,3);
 wrongPhoto=true;await assert.rejects(client.execute({action:'photo.read',kind:'shipment',id:shipment,photo_id:photo}),/another shipment/);
 profile=[{user_id:reader,role:'staff',active:false}];await assert.rejects(client.execute({action:'read',entity:'vendors'}),/no employee profile/);
});

test('readonly login is bound to exact main identity, redacts file/decrypt failures and logs out mismatches',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'factory-readonly-session-')),file=join(dir,'credentials.json');let calls=0,logout=0;
 const local={projectId:MAIN_PROJECT,userId:reader,email:'readonly@example.invalid',publishableKey:'sb_publishable_offline',encryptedPassword:'encrypted-synthetic-only'};
 let loginId=reader;
 const fetchImpl=async(url,options)=>{calls++;assert.ok(url.startsWith(MAIN_URL+'/auth/v1/'));assert.equal(options.redirect,'error');if(url.includes('/logout')){logout++;return new Response(null,{status:204})}return json({access_token:token,user:{id:loginId,email:local.email}})};
 try{
  await writeFile(file,JSON.stringify(local));
  await assert.rejects(openReadonlySession({credentialFile:file,activation:{...activation,enabled:false},fetchImpl}),/disabled/);assert.equal(calls,0);
  await assert.rejects(openReadonlySession({credentialFile:file,activation,fetchImpl,decryptPassword:()=>{throw new Error('DO_NOT_OUTPUT')}}),e=>!e.message.includes('DO_NOT_OUTPUT')&&/could not decrypt/.test(e.message));assert.equal(calls,0);
  await writeFile(file,JSON.stringify({...local,publishableKey:'sb_secret_FORBIDDEN'}));await assert.rejects(openReadonlySession({credentialFile:file,activation,fetchImpl,decryptPassword:()=>''}),/Publishable/);assert.equal(calls,0);
  await writeFile(file,JSON.stringify({...local,password:'NEVER_ALLOWED'}));await assert.rejects(openReadonlySession({credentialFile:file,activation,fetchImpl}),e=>/invalid/.test(e.message)&&!e.message.includes('NEVER_ALLOWED'));assert.equal(calls,0);
  await writeFile(file,JSON.stringify(local));const session=await openReadonlySession({credentialFile:file,activation,fetchImpl,decryptPassword:()=> 'synthetic-only'});await session.close();assert.equal(logout,1);
  loginId=randomUUID();await assert.rejects(openReadonlySession({credentialFile:file,activation,fetchImpl,decryptPassword:()=> 'synthetic-only'}),/different identity/);assert.equal(logout,2);
 }finally{await rm(dir,{recursive:true,force:true})}
});
