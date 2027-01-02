// Tool-to-tool orchestration only. No Node APIs, local paths, URL download, or logging.
// The Drive connector authorizes access. source identifies an already selected file/folder.
export async function forwardDriveOriginal({fetched,source,operation,check,upload}){
 const raw=fetched?.structuredContent;
 if(fetched?.isError||!raw||raw.id!==source?.file_id||!Array.isArray(raw.parent_ids)||!raw.parent_ids.includes(source.parent_id)||!Number.isInteger(raw.file_size_bytes)||raw.file_size_bytes<12||raw.file_size_bytes>10*1024*1024||!['image/png','image/jpeg','image/webp'].includes(raw.mime_type)||typeof raw.b64_string!=='string')throw Error('Exact authorized Drive original required');
 const original={bytes_base64:raw.b64_string,size:raw.file_size_bytes,mime_type:raw.mime_type};
 if(original.bytes_base64.length!==4*Math.ceil(original.size/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(original.bytes_base64))throw Error('Incomplete raw connector response');
 const response=await check({original}),receipt=response?.result?.structuredContent??response?.structuredContent;
 if(response?.isError||response?.result?.isError||!receipt||receipt.size!==original.size||receipt.mime_type!==original.mime_type||!/^[a-f0-9]{64}$/.test(receipt.sha256||''))throw Error('Original inspection not confirmed');
 if(!operation)return {receipt,source:{file_id:raw.id,parent_id:source.parent_id},inspection_only:true};
 const uploaded=await upload({operation,original:{...original,sha256:receipt.sha256}});
 if(uploaded?.isError||uploaded?.result?.isError||uploaded?.error)throw Error('Upload result not confirmed; preserve the same operation');
 return {receipt,source:{file_id:raw.id,parent_id:source.parent_id},uploaded};
}
