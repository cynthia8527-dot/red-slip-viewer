import {probeProtectedLogin} from './probe-protected-login.mjs';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
export async function probeRestart({metadata,credentialFile,expectedUserId,probe=probeProtectedLogin}){
 if(metadata?.project_id!=='zfcsuxihpakrsohvcwlr'||metadata?.original_machine!==true||metadata?.original_windows_user!==true)throw Error('Original machine and Windows user required');
 const boot=Date.parse(metadata.boot_utc),saved=Date.parse(metadata.saved_receipt_utc);
 if(!Number.isFinite(boot)||!Number.isFinite(saved))throw Error('Observed boot and saved receipt timestamps required');
 const receipt={project_id:'zfcsuxihpakrsohvcwlr',observed_boot_utc:metadata.boot_utc,saved_receipt_utc:metadata.saved_receipt_utc,password_prompt_count:0,business_requests:0,grant_changes:0};
 if(boot<=saved)return {...receipt,status:'awaiting_normal_restart',restart_observed:false,login_tested:false};
 const login=await probe({credentialFile,expectedUserId});
 if(login.user_id!==expectedUserId||login.login_verified!==true||login.logout_confirmed!==true)throw Error('Restart Auth verification incomplete');
 return {...receipt,status:'restart_login_verified',restart_observed:true,login_tested:true,login};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try {if(process.argv.length!==4)throw Error('Expected existing reference and UUID');let input='';for await(const chunk of process.stdin)input+=chunk;if(input.length>8192)throw Error('Unexpected metadata size');console.log(JSON.stringify(await probeRestart({metadata:JSON.parse(input),credentialFile:process.argv[2],expectedUserId:process.argv[3]})));}
 catch{console.error('Restart login not verified. Retain the saved reference; no password input or permission change was requested.');process.exitCode=1;}
}
