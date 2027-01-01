// Existing isolated fixture and existing fixed entry only. No credentials are read here.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {TEST_PROJECT} from './test-client.mjs';
if(process.platform!=='win32')throw new Error('Original Windows test login required; no request sent');
const root=fileURLToPath(new URL('../',import.meta.url));
const fixture='b8785b5d-92a8-4d0d-8cae-fa8002e65007';
const directory=resolve(root,'tests/tmp/product-photo-test-20261208');
const receiptFile=resolve(directory,'receipt.json');
const operationFile=resolve(root,'agent/examples/product-photo-test.json');
const op=JSON.parse(await readFile(operationFile,'utf8'));
if(op.action!=='photo.upload'||op.kind!=='product'||op.id!==fixture||op.previous_storage_path!==null||op.content_type!=='image/png')throw new Error('Unexpected synthetic fixture operation; no request sent');
const sha=createHash('sha256').update(Buffer.from(op.image_base64,'base64')).digest('hex');
const expectedPath=`products/${fixture}/agent-${op.request_id}-${sha}.png`;
await mkdir(directory,{recursive:true,mode:0o700});
async function save(file,value){await writeFile(file,JSON.stringify(value,null,2)+'\n',{mode:0o600})}
async function entry(name,operation){
 const path=name==='upload'?operationFile:resolve(directory,name+'.json');
 if(name!=='upload')await save(path,operation);
 const result=spawnSync('pwsh',['-NoProfile','-File',resolve(root,'agent/invoke-test.ps1'),'-OperationFile',path],{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:2*1024*1024});
 if(result.status!==0)throw new Error('Fixed test entry failed; retain this operation and inspect the same product/path before retrying. '+String(result.stderr||result.error?.message||'').split('\n')[0].slice(0,180));
 let value;try{value=JSON.parse(result.stdout)}catch{throw new Error('Fixed entry response was not JSON; inspect current fixture before retrying')}
 if(value.project_id!==TEST_PROJECT)throw new Error('Unexpected project; stop');
 return value;
}
let receipt;
try{receipt=JSON.parse(await readFile(receiptFile,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error;receipt={project_id:TEST_PROJECT,product_id:fixture,request_id:op.request_id,storage_path:expectedPath,sha256:sha,upload_link_confirmed:false,replay_confirmed:false,download_confirmed:false,original_product_page_verified:false,completed_at:null}}
if(receipt.project_id!==TEST_PROJECT||receipt.product_id!==fixture||receipt.request_id!==op.request_id||receipt.storage_path!==expectedPath)throw new Error('Saved receipt identity differs; stop');
await save(receiptFile,receipt);
const read={action:'read',entity:'products',id:fixture};
const before=(await entry('read-product',read)).record;
if(before?.id!==fixture||before.name!=='AGENTITEM_824367dc'||(before.reference_photo_path!==null&&before.reference_photo_path!==expectedPath))throw new Error('Retained synthetic product changed; no photo mutation sent');
const first=await entry('upload');
if(first.product?.id!==fixture||first.product.reference_photo_path!==expectedPath||first.storage_path!==expectedPath)throw new Error('Photo association not confirmed; inspect saved operation');
receipt.upload_link_confirmed=true;await save(receiptFile,receipt);
const replay=await entry('upload');
if(replay.replayed!==true||replay.product?.reference_photo_path!==expectedPath)throw new Error('Same-operation replay not confirmed');
receipt.replay_confirmed=true;await save(receiptFile,receipt);
const after=(await entry('read-product',read)).record;
if(after.reference_photo_path!==expectedPath)throw new Error('Product readback differs');
const photo=await entry('read-photo',{action:'photo.read',kind:'product',id:fixture});
const bytes=Buffer.from(Array.isArray(photo.bytes)?photo.bytes:Object.values(photo.bytes||{}));
if(photo.storage_path!==expectedPath||photo.sha256!==sha||createHash('sha256').update(bytes).digest('hex')!==sha)throw new Error('Associated private object download differs');
receipt.download_confirmed=true;receipt.completed_at=new Date().toISOString();await save(receiptFile,receipt);
console.log(JSON.stringify({...receipt,requires_original_calculator_page_verification:true,requires_storage_count_verification:true,receipt_file:receiptFile},null,2));
