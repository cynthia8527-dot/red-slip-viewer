import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {selectedFileBytes} from '../../agent/headless/files.mjs';import {toolDescriptors} from '../../agent/headless/schema.mjs';
const file={file_id:'file_synthetic',download_url:'https://files.example.invalid/selected.png',mime_type:'image/png'};
test('host file schema has all four required declarations, typed operations and no mandatory MIME/name',()=>{const t=toolDescriptors.find(t=>t.name==='factory_photo_upload'),s=t.inputSchema.properties.photo;assert.deepEqual(t._meta['openai/fileParams'],['photo']);assert.deepEqual(Object.keys(s.properties).sort(),['download_url','file_id','file_name','mime_type']);assert.deepEqual(s.required,['download_url','file_id']);assert.ok(toolDescriptors[0].inputSchema.properties.operation.oneOf.length>=10);});
test('unapproved URL, redirect, MIME and size failures never forward factory credentials',async()=>{
 let calls=0;const image=await readFile(new URL('../../agent/evidence/scoped-normal-640x480.png',import.meta.url));
 const options={origins:['https://files.example.invalid'],fetchImpl:async(url,o)=>{calls++;assert.equal(o.redirect,'error');assert.equal(o.credentials,'omit');assert.equal(o.headers.Authorization,undefined);return new Response(image);}};
 for(const download_url of ['http://127.0.0.1/private','https://other.example.invalid/secret','https://user:password@files.example.invalid/file'])await assert.rejects(selectedFileBytes({...file,download_url},options));assert.equal(calls,0);
 assert.deepEqual((await selectedFileBytes(file,options)).bytes,image);
 await assert.rejects(selectedFileBytes({...file,mime_type:'image/jpeg'},options));
 await assert.rejects(selectedFileBytes(file,{...options,fetchImpl:async()=>new Response(image,{headers:{'Content-Length':String(10*1024*1024+1)}})}));
 await assert.rejects(selectedFileBytes(file,{...options,fetchImpl:async()=>new Response(null,{status:302,headers:{Location:'http://127.0.0.1/private'}})}));
});
