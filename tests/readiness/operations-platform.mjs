// Focused supplement only: no previous rebuild/regression/business acceptance cases.
// A fresh official Supabase instance, normal dedicated Auth and the existing scoped executor.
import {spawnSync,spawn} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync,existsSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {randomUUID,createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import {manifest,verifyManifest} from '../rebuild/replay.mjs';import {createScopedExecutor} from '../../agent/scoped/client.mjs';import {ApiError} from '../../agent/test-client.mjs';
import {prepareHostedTest} from '../../agent/scoped/hosted-test/prepare.mjs';import {minimumOperations} from './minimum-operations.mjs';import {employeeReadback} from './employee-readback.mjs';
const cli=process.env.REBUILD_CLI;assert.ok(cli,'Pinned Supabase CLI required');const work=mkdtempSync(join(tmpdir(),'factory-operations-readiness-'));let container,browser,edge;
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const clean=s=>String(s).replace(/eyJ[A-Za-z0-9_.-]+/g,'[REDACTED]').replace(/(?:sb_secret_|sb_publishable_)[A-Za-z0-9_-]+/g,'[REDACTED]').replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[REDACTED]');
const run=(bin,args,input)=>{const r=spawnSync(bin,args,{input,encoding:'utf8',timeout:900000,maxBuffer:16*1024*1024});if(r.status!==0)throw Error(clean((bin.split('/').at(-1))+' failed: '+(r.stderr||r.error?.message||'')));return r.stdout;};
const supa=(...args)=>run(cli,[...args,'--workdir',work]);const sql=text=>run('docker',['exec','-i',container,'psql','-X','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-At'],text);
const report={suite:'focused minimum-scope entry and employee readback',previous_cases_rerun:false,remote_connections:0};
try{
 verifyManifest();assert.equal(supa('--version').trim(),'2.118.0');supa('init');const id=readFileSync(join(work,'supabase/config.toml'),'utf8').match(/^project_id = "([a-zA-Z0-9_-]+)"/m)?.[1];assert.ok(id?.startsWith('factory-operations-readiness-'));container='supabase_db_'+id;
 assert.equal(run('docker',['ps','-aq','--filter','name=^/'+container+'$']).trim(),'');supa('start');assert.equal(sql("select count(*) from pg_tables where schemaname='public'").trim(),'0');
 for(const e of manifest.migrations)sql(read('database/rebuild/'+e.file));
 sql("update storage.buckets set id='factory-photos-test',name='factory-photos-test' where id='factory-photos';");sql(read('tests/cloud/test_project_guard.sql'));
 const prepared=await prepareHostedTest(),saved=JSON.parse(read('agent/scoped/hosted-test/manifest.json'));assert.equal(prepared.sql,read('agent/scoped/hosted-test/access.test.sql'));assert.deepEqual(prepared.manifest,saved);sql(prepared.sql);sql("notify pgrst,'reload schema'");report.test_sql_sha256=saved.test_sql_sha256;
 const status=JSON.parse(supa('status','-o','json')),base=new URL(status.API_URL);assert.equal(base.protocol,'http:');assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
 const api=async(path,{token=status.SERVICE_ROLE_KEY,method='GET',body,bytes,headers={},ok=true}={})=>{const r=await fetch(new URL(path,base),{method,headers:{apikey:status.ANON_KEY,Authorization:'Bearer '+token,'Content-Type':bytes?'image/png':'application/json',...headers},body:bytes||(body===undefined?undefined:JSON.stringify(body)),redirect:'error',signal:AbortSignal.timeout(30000)});if(ok&&!r.ok)throw Error(method+' '+path.split('?')[0]+' HTTP '+r.status);return r;};
 const email='minimum-'+randomUUID()+'@example.invalid',password=randomUUID()+randomUUID();
 const account=await(await api('/auth/v1/admin/users',{method:'POST',body:{email,password,email_confirm:true}})).json();const uid=account.id;assert.match(uid,/^[a-f0-9-]{36}$/);
 sql(`insert into private.factory_agent_access(user_id,enabled,scopes,approval_reference)values('${uid}',false,'{}','disposable minimum scopes only')`);
 const login=await(await api('/auth/v1/token?grant_type=password',{method:'POST',token:status.ANON_KEY,body:{email,password}})).json();const token=login.access_token;assert.ok(token);
 const request=async(path,{method='GET',body,headers={},binary=false}={})=>{const r=await api(path,{token,method,headers,ok:false,...(body===undefined?{}:binary?{bytes:body}:{body})});const data=binary&&method==='GET'&&r.ok?new Uint8Array(await r.arrayBuffer()):await r.json().catch(()=>null);if(!r.ok)throw new ApiError(r.status,data);return data;};
 for(let n=0;;n++){try{await request('/rest/v1/rpc/factory_agent_status',{method:'POST',body:{}});break}catch(e){if(n===30||e.data?.code!=='PGRST202')throw e;await new Promise(r=>setTimeout(r,100));}}
 report.minimum=await minimumOperations({sql,uid,entry:createScopedExecutor(request,'factory-photos-test'),image:readFileSync(new URL('../../agent/evidence/scoped-normal-640x480.png',import.meta.url))});
 assert.equal(sql(`select count(*) from public.profiles where user_id='${uid}'`).trim(),'0');report.normal_nonemployee_auth=true;
 sql(`update private.factory_agent_access set enabled=true,scopes=ARRAY['read'] where user_id='${uid}'`);
 assert.equal((await request('/rest/v1/vendors?id=eq.'+report.minimum.fixtures.vendor_id)).length,1);
 const imagePath=report.minimum.fixtures.photos.product;
 await assert.rejects(request('/storage/v1/object/authenticated/factory-photos-test/'+imagePath,{binary:true}));
 sql(`update private.factory_agent_access set scopes=ARRAY['photo.read'] where user_id='${uid}'`);
 assert.deepEqual(await request('/rest/v1/vendors'),[]);assert.ok((await request('/storage/v1/object/authenticated/factory-photos-test/'+imagePath,{binary:true})).length>1000);
 sql(`update private.factory_agent_access set enabled=false where user_id='${uid}'`);report.read_and_photo_read_independent=true;
 // Restart ONLY this freshly generated disposable Auth container, then use a new process.
 run('docker',['restart','supabase_auth_'+id]);
 for(let n=0;;n++){try{await api('/auth/v1/health',{token:status.ANON_KEY});break}catch(e){if(n===60)throw e;await new Promise(r=>setTimeout(r,500));}}
 const fresh=run(process.execPath,['tests/readiness/fresh-local-auth.mjs'],JSON.stringify({url:status.API_URL,key:status.ANON_KEY,email,password,uid}));report.restarted_auth_service=JSON.parse(fresh);report.restarted_auth_service.windows_dpapi_or_os_reboot=false;
 const employeeEmail='employee-'+randomUUID()+'@example.invalid',employeePassword=randomUUID()+randomUUID();
 const employee=await(await api('/auth/v1/admin/users',{method:'POST',body:{email:employeeEmail,password:employeePassword,email_confirm:true}})).json();
 sql(`insert into public.profiles(user_id,email,role,active)values('${employee.id}','${employeeEmail}','staff',true)`);
 const employeeLogin=await(await api('/auth/v1/token?grant_type=password',{method:'POST',token:status.ANON_KEY,body:{email:employeeEmail,password:employeePassword}})).json();assert.ok(employeeLogin.access_token);
 const fingerprint=sql("select md5(string_agg(user_id::text||role||active::text,',' order by user_id)) from public.profiles").trim();
 cpSync(new URL('../../supabase/functions/',import.meta.url),join(work,'supabase/functions'),{recursive:true});
 const map=join(work,'supabase/functions/import_map.json');writeFileSync(map,JSON.stringify({imports:{'npm:@supabase/supabase-js@2':'npm:@supabase/supabase-js@2.117.2','npm:@supabase/supabase-js@2/cors':'npm:@supabase/supabase-js@2.117.2/cors'}}));
 edge=spawn(cli,['functions','serve','--import-map',map,'--workdir',work],{stdio:'ignore',detached:true});edge.on('error',()=>{});
 for(let n=0;;n++){try{await api('/functions/v1/shipments',{token:employeeLogin.access_token});break}catch(e){if(n===90)throw e;await new Promise(r=>setTimeout(r,500));}}
 report.employee_ui=await employeeReadback({status,session:employeeLogin,fixtures:report.minimum.fixtures});
 assert.equal(sql("select md5(string_agg(user_id::text||role||active::text,',' order by user_id)) from public.profiles").trim(),fingerprint);report.employee_profile_unchanged=true;
 await api('/auth/v1/logout?scope=global',{token:employeeLogin.access_token,method:'POST'});await api('/auth/v1/logout?scope=global',{token,method:'POST'});
 // Entire stack was empty at initialization; retire/delete only this disposable stack.
 report.completed_at=new Date().toISOString();report.cleanup='entire disposable containers and volumes removed in finally';
 mkdirSync('tests/tmp/readiness-operations',{recursive:true});writeFileSync('tests/tmp/readiness-operations/receipt.json',JSON.stringify(report,null,2)+'\n');console.log('FOCUSED OPERATIONS READINESS PASS '+JSON.stringify(report));
}catch(e){console.error(clean(e.message));process.exitCode=1;}
finally{await browser?.close();if(edge?.pid){try{process.kill(-edge.pid,'SIGTERM')}catch{}}try{supa('stop','--no-backup');console.log('Disposable operations containers/volumes removed')}catch(e){console.error(clean(e.message));process.exitCode=1}rmSync(work,{recursive:true,force:true});}
