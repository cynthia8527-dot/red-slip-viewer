import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {MAIN_PROJECT,MAIN_URL,assertMainConfig} from '../test-client.mjs';
export async function openScopedSession({credentialFile,activation,fetchImpl=fetch,decryptPassword}={}){
 if(activation?.enabled!==true||activation.identity_mode!=='dedicated-scoped'||activation.project_id!==MAIN_PROJECT||!activation.expected_user_id||!activation.authorization_reference||!Array.isArray(activation.allowed_actions)||!activation.allowed_actions.length||activation.allowed_actions.some(a=>!['read','photo.read','vendor.create','vendor.update','product.create','product.update','price.create','price.replace','shipment.create','shipment.update','photo.upload'].includes(a)))throw new Error('Scoped activation incomplete or disabled; no request sent');
 let local;try{local=JSON.parse(await readFile(credentialFile,'utf8'))}catch{throw new Error('Scoped credential file missing or invalid; no request sent')}
 const fields=['projectId','userId','email','publishableKey','encryptedPassword'];
 if(!local||Array.isArray(local)||Object.keys(local).some(k=>!fields.includes(k))||local.projectId!==MAIN_PROJECT||local.userId!==activation.expected_user_id||typeof local.email!=='string'||!local.email.includes('@')||typeof local.encryptedPassword!=='string')throw new Error('Scoped credential binding invalid; no request sent');
 assertMainConfig({projectId:local.projectId,publishableKey:local.publishableKey});
 if(!decryptPassword){
  if(process.platform!=='win32')throw new Error('Original Windows user required; no request sent');
  decryptPassword=value=>execFileSync('pwsh',['-NoProfile','-Command',"$ErrorActionPreference='Stop'; $s=ConvertTo-SecureString ([Console]::In.ReadToEnd()); [System.Net.NetworkCredential]::new('', $s).Password"],{input:value,encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe']}).replace(/\r?\n$/,'');
 }
 let password;try{password=decryptPassword(local.encryptedPassword)}catch{throw new Error('Original Windows user could not decrypt scoped login; no request sent')}
 if(!password)throw new Error('Empty scoped login; no request sent');
 const headers={apikey:local.publishableKey,'Content-Type':'application/json'};
 const response=await fetchImpl(MAIN_URL+'/auth/v1/token?grant_type=password',{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers,body:JSON.stringify({email:local.email,password})});password=null;
 let session;try{session=await response.json()}catch{throw new Error('Scoped login returned a non-JSON response')}
 if(!response.ok||!session.access_token)throw new Error('Scoped login failed (HTTP '+response.status+')');
 let closed=false;
 async function close(){if(closed)return;const r=await fetchImpl(MAIN_URL+'/auth/v1/logout?scope=local',{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{apikey:local.publishableKey,Authorization:'Bearer '+session.access_token}});if(!r.ok)throw new Error('Scoped logout not confirmed (HTTP '+r.status+')');closed=true}
 if(session.user?.id!==local.userId||session.user?.email!==local.email){await close();throw new Error('Scoped login returned a different identity')}
 return {publishableKey:local.publishableKey,accessToken:session.access_token,close};
}
