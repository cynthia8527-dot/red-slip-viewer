// Focused supplement only: no previous rebuild/regression/business acceptance cases.
// A fresh official Supabase instance, normal dedicated Auth and the existing scoped executor.
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {randomUUID,createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import {manifest,verifyManifest} from '../rebuild/replay.mjs';import {createScopedExecutor} from '../../agent/scoped/client.mjs';import {ApiError} from '../../agent/test-client.mjs';
import {prepareHostedTest} from '../../agent/scoped/hosted-test/prepare.mjs';import {MAX,pngAtSize} from './image-utils.mjs';
const cli=process.env.REBUILD_CLI;assert.ok(cli,'Pinned Supabase CLI required');const work=mkdtempSync(join(tmpdir(),'factory-image-readiness-'));let container,browser;
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const clean=s=>String(s).replace(/eyJ[A-Za-z0-9_.-]+/g,'[REDACTED]').replace(/(?:sb_secret_|sb_publishable_)[A-Za-z0-9_-]+/g,'[REDACTED]').replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[REDACTED]');
const run=(bin,args,input)=>{const r=spawnSync(bin,args,{input,encoding:'utf8',timeout:900000,maxBuffer:16*1024*1024});if(r.status!==0)throw Error(clean((bin.split('/').at(-1))+' failed: '+(r.stderr||r.error?.message||'')));return r.stdout;};
const supa=(...args)=>run(cli,[...args,'--workdir',work]);const sql=text=>run('docker',['exec','-i',container,'psql','-X','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-At'],text);
const report={suite:'focused image readiness',previous_cases_rerun:false,remote_connections:0,cases:[]};
try{
 verifyManifest();assert.equal(supa('--version').trim(),'2.118.0');supa('init');const id=readFileSync(join(work,'supabase/config.toml'),'utf8').match(/^project_id = "([a-zA-Z0-9_-]+)"/m)?.[1];assert.ok(id?.startsWith('factory-image-readiness-'));container='supabase_db_'+id;
 assert.equal(run('docker',['ps','-aq','--filter','name=^/'+container+'$']).trim(),'');supa('start');assert.equal(sql("select count(*) from pg_tables where schemaname='public'").trim(),'0');
 for(const e of manifest.migrations)sql(read('database/rebuild/'+e.file));
 sql("update storage.buckets set id='factory-photos-test',name='factory-photos-test' where id='factory-photos';");sql(read('tests/cloud/test_project_guard.sql'));
 const prepared=await prepareHostedTest(),saved=JSON.parse(read('agent/scoped/hosted-test/manifest.json'));assert.equal(prepared.sql,read('agent/scoped/hosted-test/access.test.sql'));assert.deepEqual(prepared.manifest,saved);sql(prepared.sql);sql("notify pgrst,'reload schema'");report.test_sql_sha256=saved.test_sql_sha256;
 const status=JSON.parse(supa('status','-o','json')),base=new URL(status.API_URL);assert.equal(base.protocol,'http:');assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
 const api=async(path,{token=status.SERVICE_ROLE_KEY,method='GET',body,bytes,headers={},ok=true}={})=>{const r=await fetch(new URL(path,base),{method,headers:{apikey:status.ANON_KEY,Authorization:'Bearer '+token,'Content-Type':bytes?'image/png':'application/json',...headers},body:bytes||(body===undefined?undefined:JSON.stringify(body)),redirect:'error',signal:AbortSignal.timeout(30000)});if(ok&&!r.ok)throw Error(method+' '+path.split('?')[0]+' HTTP '+r.status);return r;};
 const email='codex-readiness-'+randomUUID()+'@example.invalid',password=randomUUID()+randomUUID();const account=await(await api('/auth/v1/admin/users',{method:'POST',body:{email,password,email_confirm:true}})).json();assert.match(account.id,/^[a-f0-9-]{36}$/);const uid=account.id;
 const vendor=randomUUID(),product=randomUUID(),shipment=randomUUID();
 sql(`insert into private.factory_agent_access(user_id,enabled,scopes,approval_reference)values('${uid}',true,ARRAY['read','photo.read','photo.product.upload','photo.shipment.upload'],'disposable focused readiness only');
 insert into public.vendors(id,short_name)values('${vendor}','FOCUSED_SYNTHETIC');
 insert into public.products(id,name)values('${product}','FOCUSED_SYNTHETIC_ITEM');
 insert into public.shipments(id,vendor_id,vendor_name,product_id,item_name,location,status,is_demo)values('${shipment}','${vendor}','FOCUSED_SYNTHETIC','${product}','FOCUSED_SYNTHETIC_ITEM','蘆洲','未開始',false);`);
 const login=await(await api('/auth/v1/token?grant_type=password',{method:'POST',token:status.ANON_KEY,body:{email,password}})).json(),token=login.access_token;assert.ok(token);assert.equal(sql(`select count(*) from public.profiles where user_id='${uid}'`).trim(),'0');report.dedicated_normal_auth=true;
 let rpcCalls=0,storageWrites=0;
 const request=async(path,{method='GET',body,headers={},binary=false}={})=>{if(path.startsWith('/rest/v1/rpc/'))rpcCalls++;if(path.startsWith('/storage/')&&method!=='GET')storageWrites++;const r=await api(path,{token,method,headers,ok:false,...(body===undefined?{}:binary?{bytes:body}:{body})});const data=binary&&method==='GET'&&r.ok?new Uint8Array(await r.arrayBuffer()):await r.json().catch(()=>null);if(!r.ok)throw new ApiError(r.status,data);return data;};
 for(let n=0;;n++){try{await request('/rest/v1/rpc/factory_agent_status',{method:'POST',body:{}});break}catch(e){if(n===30||e.data?.code!=='PGRST202')throw e;await new Promise(r=>setTimeout(r,100));}}
 const entry=createScopedExecutor(request,'factory-photos-test');
 const executablePath=[process.env.TEST_BROWSER_PATH,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].filter(Boolean).find(existsSync);assert.ok(executablePath,'Browser required');browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});const page=await browser.newPage();report.browser=browser.version();
 const png=Buffer.from(readFileSync(new URL('../../agent/evidence/scoped-normal-640x480.png',import.meta.url)));
 const converted=await page.evaluate(async base64=>{const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));const img=await createImageBitmap(new Blob([bytes],{type:'image/png'}));const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d').drawImage(img,0,0);return ['image/jpeg','image/webp'].map(type=>({type,url:canvas.toDataURL(type,.85)}));},png.toString('base64'));
 const decode=async(bytes,type)=>page.evaluate(async({base64,type})=>{const b=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));const i=await createImageBitmap(new Blob([b],{type}));return {width:i.width,height:i.height};},{base64:bytes.toString('base64'),type});
 let previous=null;
 async function verifyPhoto(kind,bytes,type,label){
  const op={action:'photo.upload',kind,id:kind==='product'?product:shipment,request_id:randomUUID(),content_type:type,image_base64:bytes.toString('base64'),...(kind==='product'?{previous_storage_path:previous}:{})};
  const first=await entry(op),replay=await entry(op);assert.equal(replay.replayed,true);assert.equal(replay.storage_path,first.storage_path);
  const downloaded=Buffer.from(await request('/storage/v1/object/authenticated/factory-photos-test/'+first.storage_path,{binary:true}));const sha=createHash('sha256').update(bytes).digest('hex');assert.equal(createHash('sha256').update(downloaded).digest('hex'),sha);assert.deepEqual(await decode(downloaded,type),{width:640,height:480});
  assert.equal(sql(`select count(*) from storage.objects where bucket_id='factory-photos-test' and name='${first.storage_path}'`).trim(),'1');
  if(kind==='product')previous=first.storage_path;
  report.cases.push({label,kind,type,bytes:bytes.length,sha256:sha,upload:true,replay_single_object:true,private_download:true,browser_decode:true});
 }
 for(const f of converted){assert.ok(f.url.startsWith('data:'+f.type+';base64,'));const bytes=Buffer.from(f.url.split(',')[1],'base64');for(const kind of ['product','shipment'])await verifyPhoto(kind,bytes,f.type,'normal-format');}
 for(const size of [MAX-1,MAX])await verifyPhoto('shipment',pngAtSize(png,size),'image/png','size-boundary');
 const over=pngAtSize(png,MAX+1),before={rpcCalls,storageWrites,objects:sql('select count(*) from storage.objects').trim(),links:sql('select count(*) from public.shipment_photos').trim()};
 await assert.rejects(entry({action:'photo.upload',kind:'shipment',id:shipment,request_id:randomUUID(),content_type:'image/png',image_base64:over.toString('base64')}),/Supported matching image/);
 assert.equal(rpcCalls,before.rpcCalls);assert.equal(storageWrites,before.storageWrites);assert.equal(sql('select count(*) from storage.objects').trim(),before.objects);assert.equal(sql('select count(*) from public.shipment_photos').trim(),before.links);report.client_above_limit={bytes:MAX+1,rejected_before_rpc_and_storage:true};
 const serverProbe={action:'photo.prepare',kind:'shipment',id:shipment,request_id:randomUUID(),sha256:createHash('sha256').update(over).digest('hex'),content_type:'image/png'};
 const stage=await request('/rest/v1/rpc/factory_agent_execute',{method:'POST',body:{p_operation:serverProbe}});
 const rejected=await api('/storage/v1/object/factory-photos-test/'+stage.storage_path,{token,method:'POST',bytes:over,ok:false});const rejection=await rejected.json();assert.equal(rejected.ok,false);assert.ok(rejected.status===413||String(rejection.statusCode)==='413'||/maximum allowed size|exceeded.*size|too large/i.test(JSON.stringify(rejection)),JSON.stringify({status:rejected.status,error:rejection.error,message:rejection.message}));
 assert.equal(sql(`select count(*) from storage.objects where name='${stage.storage_path}'`).trim(),'0');const retired=await request('/rest/v1/rpc/factory_agent_cancel_photo',{method:'POST',body:{p_request_id:serverProbe.request_id}});assert.equal(retired.retired,true);report.server_above_limit={bytes:MAX+1,http_status:rejected.status,no_object_or_link:true,stage_retired:true};
 const paths=sql(`select path from private.factory_agent_photos where user_id='${uid}'`).trim().split('\n').filter(Boolean);await api('/storage/v1/object/factory-photos-test',{method:'DELETE',body:{prefixes:paths}});
 sql(`delete from public.shipment_photos where shipment_id='${shipment}';delete from public.shipments where id='${shipment}';delete from public.products where id='${product}';delete from public.vendors where id='${vendor}';delete from private.factory_agent_requests where user_id='${uid}';delete from private.factory_agent_photos where user_id='${uid}';delete from private.factory_agent_access where user_id='${uid}';`);
 await api('/auth/v1/logout?scope=global',{token,method:'POST'});await api('/auth/v1/admin/users/'+uid,{method:'DELETE'});
 const tables=sql("select quote_ident(schemaname)||'.'||quote_ident(tablename) from pg_tables where schemaname in ('public','private') order by 1").trim().split('\n');for(const table of [...tables,'auth.users','auth.sessions','auth.refresh_tokens','storage.objects'])assert.equal(sql('select count(*) from '+table).trim(),'0',table+' empty');
 report.cleanup_zero=true;report.completed_at=new Date().toISOString();mkdirSync('tests/tmp/readiness',{recursive:true});writeFileSync('tests/tmp/readiness/receipt.json',JSON.stringify(report,null,2)+'\n');console.log('FOCUSED IMAGE READINESS PASS '+JSON.stringify(report));
}catch(e){console.error(clean(e.message));process.exitCode=1;}
finally{await browser?.close();try{supa('stop','--no-backup');console.log('Disposable readiness containers/volumes removed')}catch(e){console.error(clean(e.message));process.exitCode=1}rmSync(work,{recursive:true,force:true});}
