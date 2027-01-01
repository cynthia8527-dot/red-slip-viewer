import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {root,ids,openUI,save} from './platform-test.mjs';
let ui,stage='open-ui';
try{
 ui=await openUI();const page=await ui.page('calculator');
 stage='select-retained-vendor';await page.locator('#vendorSearch').fill('AGENTTEST_824367dc');await page.locator('[data-vendor-id="'+ids.vendor+'"]').click();
 stage='open-retained-product';await page.locator('#productSearch').fill('AGENTITEM_824367dc');const card=page.locator('#grid .card').filter({hasText:'AGENTITEM_824367dc'});await card.locator('button[data-detail]').click();
 assert.equal(await page.locator('#dName').innerText(),'AGENTITEM_824367dc');
 stage='load-real-private-product-image';await page.waitForFunction(()=>{const i=document.querySelector('#detailPhoto img');return i?.complete&&i.naturalWidth===1});
 const data=await page.locator('#detailPhoto img').evaluate(async img=>Array.from(new Uint8Array(await(await fetch(img.currentSrc)).arrayBuffer())));
 const sha=createHash('sha256').update(Buffer.from(data)).digest('hex');assert.equal(sha,'6b1048f8a6d40bac0b2954c18fefa40c4ea7a96120fc2e54b7317c0e43c2bbec');
 const screenshot=resolve(root,'tests/tmp/factory-product-photo-20261209.png');await page.locator('#detailDialog').screenshot({path:screenshot});
 const file=resolve(root,'tests/tmp/product-photo-test-20261208/receipt.json');const receipt=JSON.parse(await readFile(file,'utf8'));assert.equal(receipt.product_id,ids.product);receipt.original_product_page_verified=true;receipt.product_page_verified_at=new Date().toISOString();receipt.screenshot=screenshot;receipt.page_image_sha256=sha;receipt.browser_network=ui.counts();assert.equal(receipt.browser_network.mainRequests,0);await save(file,receipt);
 console.log(JSON.stringify({status:'passed',product_id:ids.product,original_product_page_verified:true,image_sha256:sha,screenshot,network:ui.counts()}));
}catch(error){console.error(JSON.stringify({status:'failed',stage,message:String(error.message).replace(/https?:\/\/\S+/g,'<URL>').replace(/eyJ[A-Za-z0-9_.-]+/g,'<REDACTED>').slice(0,350)}));process.exitCode=1}
finally{await ui?.close()}