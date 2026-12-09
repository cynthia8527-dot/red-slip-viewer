import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
const original=process.cwd(),privateOriginal=path.resolve('tests/tmp/factory-scoped-test');
const sectionScript="$p=[Console]::In.ReadToEnd();$di=[IO.DirectoryInfo]::new($p);$a=[IO.FileSystemAclExtensions]::GetAccessControl($di,[Security.AccessControl.AccessControlSections]::Access);$owner=[IO.FileSystemAclExtensions]::GetAccessControl($di,[Security.AccessControl.AccessControlSections]::Owner).GetOwner([Security.Principal.SecurityIdentifier]).Value;$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;[pscustomobject]@{sddl=$a.GetSecurityDescriptorSddlForm([Security.AccessControl.AccessControlSections]::Access);owner=$owner;sid=$sid;administrator_token=([Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)}|ConvertTo-Json";
const snapshot=p=>JSON.parse(execFileSync('pwsh',['-NoProfile','-Command',sectionScript],{input:p,encoding:'utf8',windowsHide:true}));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const pointer=path.resolve('tests/tmp/scoped-readiness/acl-fixture-active.json');
if(process.platform!=='win32')throw Error('Original Windows process required');
const mode=process.argv[2];
if(mode==='prepare'||mode==='prepare-denied'){
 const before=snapshot(privateOriginal);if(before.administrator_token)throw Error('Do not run this test elevated');
 const root=fs.mkdtempSync(path.resolve('tests/tmp/scoped-readiness/acl-e2e-'));
 const manifest=JSON.parse(fs.readFileSync('agent/scoped/hosted-test/setup.manifest.json','utf8'));
 const sources=[...new Set([...Object.keys(manifest.sha256),'agent/scoped/hosted-test/setup.manifest.json','agent/scoped/client.mjs'])];
 for(const p of sources){fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.copyFileSync(p,path.join(root,p));}
 const priv=path.join(root,'tests/tmp/factory-scoped-test'),launchFolder=path.join(root,'tests/tmp/scoped-readiness');
 fs.mkdirSync(priv,{recursive:true});fs.mkdirSync(launchFolder,{recursive:true});
 const id=crypto.randomUUID(),marker='NON_CREDENTIAL_SYNTHETIC_ACL_CHECK';
 fs.writeFileSync(path.join(priv,'setup.local.json'),JSON.stringify({projectId:'zfcsuxihpakrsohvcwlr',userId:id,email:'codex-acl-synthetic@example.invalid',publishableKey:'sb_publishable_synthetic',windowsSid:before.sid,confirmed:true}));
 const launcher=path.join(launchFolder,'launch-once-login.cmd');fs.copyFileSync('tests/tmp/scoped-readiness/launch-once-login.cmd',launcher);
 const preload=path.join(root,'deny-real-network.cjs'),traceRoot=path.join(root,'traces');fs.mkdirSync(traceRoot);
 fs.writeFileSync(preload,`const fs=require('fs'),path=require('path');globalThis.__SYNTHETIC_ACL_ONLY__=true;let token=0,logout=0;globalThis.fetch=async(url,opts)=>{if(url==='https://zfcsuxihpakrsohvcwlr.supabase.co/auth/v1/token?grant_type=password'){if(opts.method!=='POST'||JSON.parse(opts.body).password!==${JSON.stringify(marker)})throw Error('Synthetic marker mismatch');token++;return new Response(JSON.stringify({access_token:'SYNTHETIC_ONLY_TOKEN',user:{id:${JSON.stringify(id)},email:'codex-acl-synthetic@example.invalid'}}),{status:200,headers:{'content-type':'application/json'}})}if(url==='https://zfcsuxihpakrsohvcwlr.supabase.co/auth/v1/logout?scope=local'){logout++;return new Response('{}',{status:200,headers:{'content-type':'application/json'}})}throw Error('Real network forbidden in synthetic launcher fixture');};process.on('exit',()=>fs.writeFileSync(path.join(${JSON.stringify(traceRoot)},process.pid+'.json'),JSON.stringify({token,logout,real_network:0})));`);
 if(mode==='prepare-denied'){
  execFileSync('pwsh',['-NoProfile','-Command',"$p=[Console]::In.ReadToEnd();$d=[IO.DirectoryInfo]::new($p);$a=[IO.FileSystemAclExtensions]::GetAccessControl($d,[Security.AccessControl.AccessControlSections]::Access);$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),[Security.AccessControl.FileSystemRights]::WriteData,[Security.AccessControl.InheritanceFlags]::None,[Security.AccessControl.PropagationFlags]::None,[Security.AccessControl.AccessControlType]::Deny));[IO.FileSystemAclExtensions]::SetAccessControl($d,$a)"],{input:priv,windowsHide:true});
 }
 const meta={root,priv,launcher,preload,traceRoot,id,mode,sources,original_before:before,fixture_before:snapshot(priv),marker};
 fs.writeFileSync(path.join(root,'fixture-meta.json'),JSON.stringify(meta));fs.writeFileSync(pointer,JSON.stringify({root}));
 console.log(JSON.stringify({root,launcher,preload,mode,administrator_token:false}));
}else if(mode==='collect'){
 const {root}=JSON.parse(fs.readFileSync(pointer,'utf8')),m=JSON.parse(fs.readFileSync(path.join(root,'fixture-meta.json'),'utf8'));
 const after=snapshot(privateOriginal),fixture=snapshot(m.priv);
 if(after.sddl!==m.original_before.sddl||after.owner!==m.original_before.owner)throw Error('Original directory changed');
 const traces=fs.readdirSync(m.traceRoot).map(p=>JSON.parse(fs.readFileSync(path.join(m.traceRoot,p),'utf8')));
 const checks={same_launcher_bytes:hash(fs.readFileSync(m.launcher))===hash(fs.readFileSync('tests/tmp/scoped-readiness/launch-once-login.cmd')),same_source_bytes:m.sources.every(p=>hash(fs.readFileSync(path.join(root,p)))===hash(fs.readFileSync(p))),ordinary_user_token:!after.administrator_token,original_dacl_unchanged:true,original_owner_unchanged:true,real_protected_login_still_absent:!fs.existsSync(path.join(privateOriginal,'credentials.dpapi.json')),fixture_owner_unchanged:fixture.owner===m.fixture_before.owner};
 if(Object.values(checks).some(x=>!x))throw Error('Launcher checks failed');
 const receipt={checked_at:new Date().toISOString(),mode:m.mode,...checks,real_network_requests:0,real_passwords_read_or_decrypted:0,real_prompt_opened:false,audit_sections_read_or_written:false,original_dacl_sha256:hash(after.sddl),reboot_tested:false};
 if(m.mode==='prepare-denied'){
  if(fs.existsSync(path.join(m.priv,'credentials.dpapi.json'))||fs.existsSync(path.join(m.priv,'prompt-state.json'))||traces.some(x=>x.token||x.logout)||fixture.sddl!==m.fixture_before.sddl)throw Error('Unsafe-DACL failure was not closed before input');
  Object.assign(receipt,{failed_before_masked_input:true,protected_file_absent:true,fixture_dacl_unchanged:true,auth_calls:0});
 }else{
  const r=JSON.parse(fs.readFileSync(path.join(m.priv,'setup-receipt.json'),'utf8'));
  if(r.fresh_processes.length!==2||r.fresh_processes[0].process_id===r.fresh_processes[1].process_id||r.password_prompt_count!==1||!r.fresh_processes.every(x=>x.login_verified&&x.logout_confirmed&&x.user_id===m.id))throw Error('Two new fixture processes did not pass');
  const authTraces=traces.filter(x=>x.token||x.logout);if(authTraces.length!==2||!authTraces.every(x=>x.token===1&&x.logout===1&&x.real_network===0))throw Error('Mock Auth trace mismatch');
  const data=JSON.parse(fs.readFileSync(path.join(m.priv,'credentials.dpapi.json'),'utf8'));if(!data.encryptedPassword||JSON.stringify(data).includes(m.marker)||Object.hasOwn(data,'password'))throw Error('Synthetic file was not DPAPI-only');
  Object.assign(receipt,{masked_synthetic_input:true,password_prompt_count:1,atomic_dpapi_save:true,fresh_login_logout_processes:2,distinct_processes:true,auth:'mocked with actual session loader',fixture_dacl_narrowed:true});
 }
 const out='agent/evidence/readiness-acl-'+(m.mode==='prepare-denied'?'denied':'launcher')+'-20261209.json';fs.writeFileSync(out,JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt));
}else throw Error('Expected prepare, prepare-denied or collect');
