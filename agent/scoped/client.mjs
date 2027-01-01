// Shared dedicated-account mutation path. request is supplied by the hard-bound
// factory client; no URL, password, role, SQL or service key is accepted in an operation.
import {createHash} from 'node:crypto';
export function createScopedExecutor(request,bucket){
 const rpc=op=>request('/rest/v1/rpc/factory_agent_execute',{method:'POST',body:{p_operation:op}});
 return async op=>{
  if(op.action!=='photo.upload')return rpc(op);
  const bytes=Buffer.from(op.image_base64,'base64');
  const type=op.content_type;
  const valid=type==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):type==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:type==='image/webp'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP':false;
  if(!valid||bytes.length<12||bytes.length>10*1024*1024)throw Error('Supported matching image required, at most 10 MiB');
  if(op.kind==='product'&&!Object.hasOwn(op,'previous_storage_path'))throw Error('Read current product photo first');
  const sha=createHash('sha256').update(bytes).digest('hex');
  const {image_base64,...envelope}=op;const commit={...envelope,sha256:sha};
  const prepared=await rpc({...commit,action:'photo.prepare'}),path=prepared.storage_path;
  const prefix=(op.kind==='product'?'products/':'shipments/')+op.id+'/agent-'+op.request_id+'-'+sha+'.';
  if(typeof path!=='string'||!path.startsWith(prefix)||!/\.(png|jpg|webp)$/.test(path))throw Error('Unexpected reserved photo path');
  const encoded=path.split('/').map(encodeURIComponent).join('/');
  try{
   let existing;
   try{existing=await request('/storage/v1/object/authenticated/'+bucket+'/'+encoded,{binary:true});}
   catch(e){if(!([400,404].includes(e.status)&&['not_found','Object not found'].includes(e.data?.error||e.data?.message)))throw e;}
   if(existing){if(createHash('sha256').update(existing).digest('hex')!==sha)throw Error('Existing staged image differs');}
   else try{await request('/storage/v1/object/'+bucket+'/'+encoded,{method:'POST',binary:true,body:bytes,headers:{'Content-Type':type,'x-upsert':'false'}})}
   catch(e){ // Two callers may race to upload the identical immutable object.
    if(e.status!==409&&e.data?.statusCode!=='409')throw e;
    const uploaded=await request('/storage/v1/object/authenticated/'+bucket+'/'+encoded,{binary:true});
    if(createHash('sha256').update(uploaded).digest('hex')!==sha)throw Error('Concurrent staged image differs');
   }
   return {...await rpc(commit),sha256:sha};
  }catch(error){
   // Resolve a lost commit reply BEFORE cleanup. A successful replay is conclusive.
   try{return {...await rpc(commit),sha256:sha,reconciled:true};}catch{}
   let cleanupPending=true;
   try{
    const cancelled=await request('/rest/v1/rpc/factory_agent_cancel_photo',{method:'POST',body:{p_request_id:op.request_id}});
    if(cancelled.retired!==true||cancelled.storage_path!==path)throw Error('Unconfirmed retirement');
    await request('/storage/v1/object/'+bucket,{method:'DELETE',body:{prefixes:[path]}});cleanupPending=false;
   }catch{}
   const failure=new Error(cleanupPending?'Photo result uncertain or cleanup pending; retain the same operation and inspect its receipt':'Photo failed; unlinked staged object retired and cleaned; retain receipt before retrying');
   failure.cause=error;failure.cleanup_pending=cleanupPending;failure.storage_path=path;throw failure;
  }
 };
}
