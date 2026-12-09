import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { assertTestConfig, TEST_PROJECT, TEST_URL } from './test-client.mjs';

// Exactly one owner-approved hosted TEST alias; keep its address out of public source.
const approvedAliasDigest='ba2a6b492151c349541768080159dc029dba4b5191cd390b003ccabe4f89ce72';
export function isAllowedTestEmail(value) {
 return typeof value==='string' && (/^codex-[a-z0-9-]+@example\.invalid$/i.test(value) || createHash('sha256').update(value.toLowerCase()).digest('hex')===approvedAliasDigest);
}

export async function openTestSession({credentialFile,env=process.env}={}) {
  const configuredFile=credentialFile||env.TEST_CLOUD_CREDENTIAL_FILE;
  const source=configuredFile||new URL('../tests/cloud/credentials.local.json',import.meta.url);
  let local={},fileFound=false;
  try{const text=await readFile(source,'utf8');fileFound=true;try{local=JSON.parse(text);}catch{throw new Error('Test credentials file is invalid; no request sent');}}
  catch(error){if(error.code!=='ENOENT')throw error;if(configuredFile)throw new Error('Configured test credentials file is missing; no request sent');}
  if(fileFound&&(!local||typeof local!=='object'||Array.isArray(local)||local.projectId!==TEST_PROJECT))throw new Error('Credentials file must identify factory-board-test; no request sent');
  const projectId=env.TEST_CLOUD_PROJECT_ID||local.projectId;
  const publishableKey=env.TEST_CLOUD_PUBLISHABLE_KEY||local.publishableKey;
  assertTestConfig({projectId,publishableKey});
  let accessToken=env.TEST_CLOUD_ACCESS_TOKEN,session=null,loggedIn=false;
  if(!accessToken) {
    const email=env.TEST_CLOUD_EMAIL||local.email;
    let password=env.TEST_CLOUD_PASSWORD;
    if(!password&&local.encryptedPassword&&process.platform==='win32') {
      const decrypt="$secret = ConvertTo-SecureString ([Console]::In.ReadToEnd()); [System.Net.NetworkCredential]::new('', $secret).Password";
      password=execFileSync('pwsh',['-NoProfile','-Command',decrypt],{input:local.encryptedPassword,encoding:'utf8',windowsHide:true}).trimEnd();
    }
    if(!isAllowedTestEmail(email)||!password)throw new Error('Existing test account credentials or a test user access token required; no request sent');
    const response=await fetch(`${TEST_URL}/auth/v1/token?grant_type=password`,{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{apikey:publishableKey,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
    if(!String(response.headers.get('content-type')).includes('application/json'))throw new Error('Test login returned HTTP '+response.status+' with a non-JSON response');
    session=await response.json();
    if(!response.ok||!session.access_token||session.user?.email!==email)throw new Error(`Test login failed (HTTP ${response.status})`);
    accessToken=session.access_token;loggedIn=true;
  }
  return {publishableKey,accessToken,session,async close(){
    if(!loggedIn)return;
    const response=await fetch(`${TEST_URL}/auth/v1/logout?scope=local`,{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{apikey:publishableKey,Authorization:`Bearer ${accessToken}`}});
    if(!response.ok)throw new Error(`Test session logout not confirmed (HTTP ${response.status})`);
    loggedIn=false;
  }};
}
