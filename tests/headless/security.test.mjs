import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {createFactoryMcpHandler,createIsolatedFactoryMcpHandler} from '../../agent/headless/handler.mjs';
const id=randomUUID(),base='http://127.0.0.1:54321',options={base,expectedUserId:id,publishableKey:'sb_publishable_synthetic',approvalReference:'isolated only'};
test('headless candidate is disabled by default, authenticates discovery correctly, rejects remote fixture and service keys',async()=>{
 let called=0;const handler=createIsolatedFactoryMcpHandler({...options,fetchImpl:async()=>{called++;throw Error('must not request')}});
 assert.equal((await handler(new Request(base+'/mcp',{method:'POST',body:'{}'}))).status,503);assert.equal(called,0);
 const metadata=await handler(new Request(base+'/.well-known/oauth-protected-resource'));assert.equal(metadata.status,200);assert.deepEqual((await metadata.json()).authorization_servers,[base+'/auth/v1']);
 assert.throws(()=>createIsolatedFactoryMcpHandler({...options,base:'https://example.invalid'}),/loopback/);
 assert.throws(()=>createFactoryMcpHandler({...options,publishableKey:'sb_secret_FORBIDDEN'}),/publishable/);
});
test('missing, wrong-issuer, wrong-user and unapproved OAuth-client credentials fail before resource requests',async()=>{
 let calls=0;const handler=createIsolatedFactoryMcpHandler({...options,enabled:true,oauthClientId:'approved-isolated-client',fetchImpl:async()=>{calls++;throw Error('must not request')}});
 const req=t=>new Request(base+'/mcp',{method:'POST',headers:t?{Authorization:'Bearer '+t}:{},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})});
 assert.equal((await handler(req())).status,401);
 const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');const token=v=>enc({alg:'none'})+'.'+enc({sub:id,iss:base+'/auth/v1',role:'authenticated',...v})+'.synthetic';
 assert.equal((await handler(req(token({iss:'https://other.example.invalid/auth/v1'})))).status,401);
 assert.equal((await handler(req(token({sub:randomUUID()})))).status,403);
 assert.equal((await handler(req(token({client_id:'unapproved'})))).status,403);assert.equal(calls,0);
});

test('official Auth invalid-token responses become an OAuth refresh challenge, not a scope denial',async()=>{
 const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');const token=encode({alg:'none'})+'.'+encode({sub:id,iss:base+'/auth/v1',role:'authenticated'})+'.synthetic';
 for(const status of [400,401,403]){let calls=0;const handler=createIsolatedFactoryMcpHandler({...options,enabled:true,fetchImpl:async url=>{calls++;assert.equal(url,base+'/auth/v1/user');return new Response(JSON.stringify({code:'bad_jwt'}),{status});}});const response=await handler(new Request(base+'/mcp',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})}));assert.equal(response.status,401);assert.match(response.headers.get('www-authenticate'),/resource_metadata/);assert.equal(calls,1);}
});
