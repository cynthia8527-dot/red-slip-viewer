import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('published consent imports use the same fixed application root at both slash spellings',()=>{
 const html=readFileSync(new URL('../../board/oauth/consent/index.html',import.meta.url),'utf8');
 const imports=[...html.matchAll(/from ['"]([^'"]+)['"]/g)].map(m=>m[1]).filter(p=>!p.startsWith('https://'));
 const expected=['config.js','agent/headless/consent/connections.mjs?v=g3-48f0231','agent/headless/consent/controller.mjs'].map(p=>'https://cynthia8527-dot.github.io/red-slip-viewer/'+p);
 const registry=readFileSync(new URL('../../agent/headless/consent/connections.mjs',import.meta.url),'utf8');
 assert.match(registry,/import daily from '\.\/config\.mjs'/);
 assert.equal(imports.length,3);
 for(const path of ['board/oauth/consent/','board//oauth/consent/'])assert.deepEqual(imports.map(p=>new URL(p,'https://cynthia8527-dot.github.io/red-slip-viewer/'+path+'?authorization_id=synthetic').href),expected,path);
});
