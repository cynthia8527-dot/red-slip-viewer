// Original Windows, retained isolated TEST fixtures only. Never accepts a target URL.
if(process.platform!=='win32')throw new Error('Original Windows test environment required');
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {resolve,dirname,sep,extname} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {TEST_PROJECT,TEST_URL,TEST_BUCKET} from '../test-client.mjs';
import {openTestSession} from '../test-session.mjs';
export const root=resolve(import.meta.dirname,'../..');
export const ids={vendor:'d31a0dc7-d0f5-47de-97ed-5960b65702d4',product:'b8785b5d-92a8-4d0d-8cae-fa8002e65007',shipment:'f620e2cc-2991-4d54-a32e-00aed66c547a',price:'60e6d80f-41dd-4934-ae23-6292afffcdb7'};
export const folder=resolve(root,'tests/tmp/factory-writes-20261209');
export async function save(path,value){await mkdir(dirname(path),{recursive:true});await writeFile(path,JSON.stringify(value,null,2)+'\n',{mode:0o600})}
export async function entry(name,op){assert.match(name,/^[a-z0-9-]+$/);const file=resolve(folder,name+'.json');await save(file,op);const result=spawnSync('pwsh',['-NoProfile','-File',resolve(root,'agent/invoke-test.ps1'),'-OperationFile',file],{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:4*1024*1024});if(result.status!==0)throw new Error('Fixed test entry failed '+name+': '+String(result.stderr||result.error?.message||'').split('\n')[0].slice(0,180));const value=JSON.parse(result.stdout);assert.equal(value.project_id,TEST_PROJECT);return value}
export const read=(entity,id)=>entry('read-'+entity.replaceAll('_','-'),{action:'read',entity,id}).then(r=>r.record);
export async function openUI(){
 const credential=resolve(root,'../red-slip-viewer/tests/cloud/credentials.local.json');
 const session=await openTestSession({credentialFile:credential,env:{}});
 const requireOriginal=createRequire(resolve(dirname(credential),'../../package.json'));
 const {chromium}=requireOriginal('playwright-core');let browser,server,deniedNetwork=0,mainRequests=0;
 try{
  server=createServer(async(req,res)=>{const path=new URL(req.url,'http://127.0.0.1').pathname;if(path==='/config.local.js'){res.setHeader('Content-Type','text/javascript');return res.end('export default '+JSON.stringify({supabaseUrl:TEST_URL,supabaseKey:session.publishableKey,storageBucket:TEST_BUCKET}));}const file=resolve(root,'.'+path);if(!file.startsWith(root+sep)||!['.html','.js','.css'].includes(extname(file))){res.writeHead(404).end();return}try{res.setHeader('Content-Type',extname(file)==='.js'?'text/javascript':extname(file)==='.css'?'text/css':'text/html');res.end(await readFile(file));}catch{res.writeHead(404).end()}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  const context=await browser.newContext({viewport:{width:1400,height:1100}});
  await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname==='icqdmzndjmxffnlciijs.supabase.co')mainRequests++;if(u.origin===origin||u.origin===TEST_URL||u.hostname==='esm.sh')return route.continue();deniedNetwork++;return route.abort()});
  await context.addInitScript(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:'sb-'+TEST_PROJECT+'-auth-token',value:session.session});
  return {async page(type){assert.ok(['calculator','vendors','board'].includes(type));const page=await context.newPage();page.setDefaultTimeout(30000);await page.goto(origin+'/'+type+'/index.html');return page},async close(){await browser.close();await new Promise(r=>server.close(r));await session.close()},counts:()=>({deniedNetwork,mainRequests})};
 }catch(error){await browser?.close();if(server)await new Promise(r=>server.close(r));await session.close();throw error}
}