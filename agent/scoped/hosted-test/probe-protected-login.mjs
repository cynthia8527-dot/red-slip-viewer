import {openTestSession} from '../../test-session.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function probeProtectedLogin({credentialFile,expectedUserId,openSession=openTestSession}) {
 if(!credentialFile||!uuid.test(expectedUserId||''))throw Error('Exact protected TEST reference and verified UUID required');
 const session=await openSession({credentialFile,env:{}});
 let id;
 try {id=session.session?.user?.id;if(id?.toLowerCase()!==expectedUserId.toLowerCase())throw Error('Dedicated TEST identity mismatch');}
 finally {await session.close();}
 return {project_id:'zfcsuxihpakrsohvcwlr',user_id:id,login_verified:true,logout_confirmed:true,process_id:process.pid};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{if(process.argv.length!==4)throw Error('Expected protected reference and UUID');console.log(JSON.stringify(await probeProtectedLogin({credentialFile:process.argv[2],expectedUserId:process.argv[3]})));}
 catch{console.error('Protected TEST login was not verified. No credential values were printed.');process.exitCode=1;}
}
