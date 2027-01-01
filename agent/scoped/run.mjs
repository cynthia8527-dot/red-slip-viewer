import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createMainEntry,MAIN_PROJECT,validateOperationEnvelope} from '../test-client.mjs';
import {openScopedSession} from './session.mjs';
try{
 if(process.argv.length!==5)throw Error('Usage: run.mjs operation.json activation.local.json original-credentials.dpapi.json');
 let op,activation;try{op=JSON.parse(await readFile(process.argv[2],'utf8'));activation=JSON.parse(await readFile(process.argv[3],'utf8'))}catch{throw Error('Scoped operation or activation invalid; no request sent')}
 validateOperationEnvelope(op);
 if(activation?.enabled!==true||activation.identity_mode!=='dedicated-scoped'||!activation.allowed_actions?.includes(op.action))throw Error('Scoped activation/action disabled; no request sent');
 if(!['read','photo.read'].includes(op.action)){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(op.request_id||''))throw Error('Write request_id required before login');
  const folder=resolve(import.meta.dirname,'../../tests/tmp/factory-scoped/main-operations');await mkdir(folder,{recursive:true,mode:0o700});
  const file=resolve(folder,op.request_id.toLowerCase()+'.json'),content=JSON.stringify(op,null,2)+'\n';
  try{await writeFile(file,content,{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e;if(await readFile(file,'utf8')!==content)throw Error('Request key reused with changed data; no request sent')}
 }
 const session=await openScopedSession({credentialFile:process.argv[4],activation});
 try{
  const result=await createMainEntry({projectId:MAIN_PROJECT,publishableKey:session.publishableKey,accessToken:session.accessToken,activation}).execute(op);
  if(result.bytes){const directory=resolve(import.meta.dirname,'../../tests/tmp/factory-scoped/photos');await mkdir(directory,{recursive:true,mode:0o700});const file=resolve(directory,result.sha256+'.bin');await writeFile(file,result.bytes,{mode:0o600});delete result.bytes;result.local_photo_file=file;}
  console.log(JSON.stringify({project_id:MAIN_PROJECT,mode:'dedicated-scoped',...result},null,2));
 }finally{await session.close()}
}catch(error){console.error(String(error.message).slice(0,500));console.error('Inspect the same IDs and saved operation after any uncertain result; never invent a new request key.');process.exitCode=1}
