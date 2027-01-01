// Only host-supplied file params and deployment-reviewed exact origins are accepted.
// Never forward factory Authorization/cookies to a file origin. No redirects or persistence.
export const fileSchema={type:'object',properties:{download_url:{type:'string'},file_id:{type:'string'},mime_type:{type:'string'},file_name:{type:'string'}},required:['download_url','file_id'],additionalProperties:false};
export function imageMime(bytes){return bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'image/jpeg':bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)?'image/png':Buffer.from(bytes).toString('ascii',0,4)==='RIFF'&&Buffer.from(bytes).toString('ascii',8,12)==='WEBP'?'image/webp':null;}
export async function selectedFileBytes(file,{origins,isolated=false,fetchImpl=fetch}){
 if(!file||typeof file.file_id!=='string'||!file.file_id||file.file_id.length>200||typeof file.download_url!=='string'||Object.keys(file).some(k=>!['download_url','file_id','mime_type','file_name'].includes(k)))throw Error('Host file params required');
 const url=new URL(file.download_url);if(url.username||url.password||url.hash||!(origins||[]).includes(url.origin))throw Error('File origin not approved');
 if(isolated){if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Isolated file origin must be loopback');}
 else if(url.protocol!=='https:'||(['localhost','127.0.0.1','[::1]'].includes(url.hostname)||/^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname)||url.hostname.includes(':')||/\.(?:local|localhost|internal)$/.test(url.hostname)))throw Error('Approved HTTPS file origin required');
 const response=await fetchImpl(url.href,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(20000),headers:{Accept:'image/*'}});
 if(!response.ok||Number(response.headers.get('content-length')||0)>10*1024*1024||!response.body)throw Error('Selected file unavailable or too large');
 const chunks=[];let size=0;const reader=response.body.getReader();try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>10*1024*1024){await reader.cancel();throw Error('Selected file too large');}chunks.push(part.value);}}finally{reader.releaseLock();}
 const bytes=Buffer.concat(chunks.map(c=>Buffer.from(c))),mime=imageMime(bytes);if(size<12||!mime||(file.mime_type&&file.mime_type!==mime))throw Error('Matching PNG/JPEG/WebP required');return {bytes,mime};
}
