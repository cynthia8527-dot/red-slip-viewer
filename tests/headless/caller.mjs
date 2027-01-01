// Fresh-process client fixture. Tokens enter/leave only through anonymous IPC, never files/logs.
import {createClient} from '@supabase/supabase-js';
process.once('message',async input=>{
 try{
  for(const raw of [input.apiUrl,input.mcpUrl]){const u=new URL(raw);if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname))throw Error('Loopback required');}
  let session=input.session;
  if(input.refresh){const auth=createClient(input.apiUrl,input.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const result=await auth.auth.refreshSession({refresh_token:input.session.refresh_token});if(result.error||!result.data.session)throw Error('Refresh rejected');session=result.data.session;}
  const response=await fetch(input.mcpUrl,{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:input.id??1,method:'tools/call',params:{name:input.tool,arguments:input.arguments}}),redirect:'error'});
  const body=await response.json();process.send({status:response.status,body,...(input.refresh?{session}:{})});
 }catch{process.send({error:'Fresh-process client failed without credential output'});process.exitCode=1;}
});
