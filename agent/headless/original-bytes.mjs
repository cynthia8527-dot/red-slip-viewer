// Candidate connector-original transport. No URLs, file paths, fetch, or persistence.
import {createHash} from 'node:crypto';
import {imageMime} from './files.mjs';
export const MAX_ORIGINAL_BYTES=10*1024*1024;
export const originalSchema={type:'object',properties:{bytes_base64:{type:'string',minLength:16,maxLength:4*Math.ceil(MAX_ORIGINAL_BYTES/3)},size:{type:'integer',minimum:12,maximum:MAX_ORIGINAL_BYTES},mime_type:{enum:['image/png','image/jpeg','image/webp']},sha256:{type:'string',pattern:'^[a-f0-9]{64}$'}},required:['bytes_base64','size','mime_type'],additionalProperties:false};
export function verifyOriginal(original,{requireHash=false}={}){
 if(!original||Object.keys(original).some(k=>!['bytes_base64','size','mime_type','sha256'].includes(k))||!Number.isInteger(original.size)||original.size<12||original.size>MAX_ORIGINAL_BYTES||!['image/png','image/jpeg','image/webp'].includes(original.mime_type))throw Error('Bounded original image metadata required');
 const encoded=original.bytes_base64;
 if(typeof encoded!=='string'||encoded.length!==4*Math.ceil(original.size/3)||encoded.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw Error('Complete canonical original bytes required');
 const bytes=Buffer.from(encoded,'base64');
 if(bytes.length!==original.size||bytes.toString('base64')!==encoded)throw Error('Original size or encoding changed');
 const mime=imageMime(bytes);if(!mime||mime!==original.mime_type)throw Error('Original MIME changed');
 const sha256=createHash('sha256').update(bytes).digest('hex');
 if((requireHash&&!original.sha256)||(original.sha256!==undefined&&(!/^[a-f0-9]{64}$/.test(original.sha256)||original.sha256!==sha256)))throw Error('Original hash changed');
 return {bytes,receipt:{size:bytes.length,mime_type:mime,sha256}};
}
