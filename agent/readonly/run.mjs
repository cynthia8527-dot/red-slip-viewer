import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createMainEntry,MAIN_PROJECT,validateOperationEnvelope} from '../test-client.mjs';
import {openReadonlySession} from './session.mjs';
try{
 if(process.argv.length!==5)throw new Error('Usage: run.mjs operation.json activation.local.json credentials.dpapi.json');
 let op,activation;try{op=JSON.parse(await readFile(process.argv[2],'utf8'));activation=JSON.parse(await readFile(process.argv[3],'utf8'))}catch{throw new Error('Readonly operation or activation file invalid; no request sent')}
 validateOperationEnvelope(op);
 if(!['read','photo.read'].includes(op.action))throw new Error('Readonly entry rejects mutations before login');
 const session=await openReadonlySession({credentialFile:process.argv[4],activation});
 try{
  const client=createMainEntry({projectId:MAIN_PROJECT,publishableKey:session.publishableKey,accessToken:session.accessToken,activation});
  const result=await client.execute(op);
  if(result.bytes){
   const directory=resolve(import.meta.dirname,'../../tests/tmp/factory-readonly/photos');await mkdir(directory,{recursive:true,mode:0o700});
   const path=resolve(directory,result.sha256+'.bin');await writeFile(path,result.bytes,{mode:0o600});delete result.bytes;result.local_photo_file=path;
  }
  console.log(JSON.stringify({project_id:MAIN_PROJECT,mode:'dedicated-readonly',...result},null,2));
 }finally{await session.close()}
}catch(error){console.error(String(error.message).slice(0,500));process.exitCode=1}
