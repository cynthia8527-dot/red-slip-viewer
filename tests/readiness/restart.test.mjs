import test from 'node:test';import assert from 'node:assert/strict';
import {probeRestart} from '../../agent/scoped/hosted-test/probe-restart.mjs';
const expectedUserId='11111111-1111-4111-8111-111111111111';
const metadata={project_id:'zfcsuxihpakrsohvcwlr',original_machine:true,original_windows_user:true,boot_utc:'2026-12-11T00:00:00Z',saved_receipt_utc:'2026-12-09T03:57:09Z'};
test('restart probe blocks Auth before an observed normal restart and rejects foreign identity context',async()=>{
 let calls=0;const probe=async()=>{calls++;throw Error('Unexpected Auth')};
 for(const patch of [{boot_utc:'2026-12-08T00:00:00Z'},{boot_utc:metadata.saved_receipt_utc}]){const r=await probeRestart({metadata:{...metadata,...patch},probe});assert.equal(r.status,'awaiting_normal_restart');assert.equal(r.login_tested,false);}
 for(const patch of [{original_machine:false},{original_windows_user:false},{project_id:'main'},{boot_utc:'invalid'}])await assert.rejects(probeRestart({metadata:{...metadata,...patch},probe}));
 assert.equal(calls,0);
});
test('restart probe reuses explicit saved reference only, requires login plus logout and reports actual boundary',async()=>{
 const login={user_id:expectedUserId,login_verified:true,logout_confirmed:true,process_id:123};
 const r=await probeRestart({metadata,credentialFile:'synthetic-reference',expectedUserId,probe:async args=>{assert.deepEqual(args,{credentialFile:'synthetic-reference',expectedUserId});return login;}});
 assert.equal(r.status,'restart_login_verified');assert.equal(r.password_prompt_count,0);assert.equal(r.business_requests,0);assert.equal(r.grant_changes,0);
 await assert.rejects(probeRestart({metadata,expectedUserId,probe:async()=>({...login,logout_confirmed:false})}));
 await assert.rejects(probeRestart({metadata,expectedUserId,probe:async()=>({...login,user_id:'different'})}));
});
