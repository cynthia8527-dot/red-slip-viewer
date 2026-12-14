import assert from 'node:assert/strict';
export const MAX=10*1024*1024;
export function crc32(bytes){let c=0xffffffff;for(const v of bytes){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
// Insert a valid ignorable ancillary chunk before IEND, rather than making a
// truncated image or merely lying about Content-Length for the size boundary.
export function pngAtSize(original,target){
 assert.ok(target>=original.length+12);assert.equal(original.toString('ascii',original.length-8,original.length-4),'IEND');
 const body=Buffer.alloc(target-original.length-12),type=Buffer.from('paDd'),header=Buffer.alloc(4),crc=Buffer.alloc(4);header.writeUInt32BE(body.length);crc.writeUInt32BE(crc32(Buffer.concat([type,body])));
 return Buffer.concat([original.subarray(0,-12),header,type,body,crc,original.subarray(-12)]);
}
