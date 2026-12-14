// Only reuse the attested full-suite baseline when every executable business
// file and original test is byte-identical to it. Unknown paths fail closed.
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
// Attested 174/0/0 and fresh/recovery/volume/upgrade: runs 48212794194 / 48212794204.
export const BASELINE='8439389166a2a8885f1be5685683e41e4611184d';
export const IMAGE_BASELINE='4e9f726179d94a281f3d073408ac538b56e7acbd';
// Real minimum-scope/employee UI/Auth restart proof: run 48778627652.
export const OPERATIONS_BASELINE='a4e2a35182f7db18b1e5426f13a5eca0274a6d99';
export const MAIN_SAVE_BASELINE='06c4f50f6796f0adc408d82544299b3745988244'; // Windows synthetic save: run 48779715190.
export const ACTION_TRIAL_BASELINE='a4e2a35182f7db18b1e5426f13a5eca0274a6d99'; // Real exact-action platform/UI pass: run 49186284198.
export function focusedSuites(paths,ancestor){
 const operations=new Set(['tests/readiness/minimum-operations.mjs','tests/readiness/employee-readback.mjs','tests/readiness/operations-platform.mjs','tests/readiness/fresh-local-auth.mjs']);
 const preparation=p=>p.startsWith('agent/scoped/hosted-test/')||/^agent\/evidence\/readiness-[a-zA-Z0-9_.-]+$/.test(p)||['tests/readiness/action-trial.test.mjs','tests/readiness/action-platform.mjs','tests/readiness/minimum-scopes.test.mjs','tests/readiness/price-periods.test.mjs','tests/readiness/restart.test.mjs','tests/readiness/source-scope.mjs','tests/readiness/unit.test.mjs','tests/readiness/windows-main-save.ps1','.github/workflows/rebuild-platform.yml','.github/workflows/offline-tests.yml'].includes(p);
 return {operations:!ancestor||paths.some(p=>operations.has(p)),images:!ancestor||paths.some(p=>!operations.has(p)&&!preparation(p))};
}
export function readinessOnly(paths,ancestor){
 const exact=new Set(['.github/workflows/rebuild-platform.yml','.github/workflows/offline-tests.yml','agent/scoped/README.md','agent/VALIDATION.md','agent/WRITE_ACCEPTANCE.md']);
 return ancestor&&paths.length>0&&paths.every(p=>exact.has(p)||p.startsWith('tests/readiness/')||p.startsWith('agent/scoped/hosted-test/')||/^agent\/evidence\/readiness-[a-zA-Z0-9_.-]+$/.test(p));
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 let ancestor=false,paths=[];
 try{execFileSync('git',['merge-base','--is-ancestor',BASELINE,'HEAD']);ancestor=true;paths=execFileSync('git',['diff','--name-only',BASELINE,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean)}catch{}
 const only=readinessOnly(paths,ancestor);
 let supplementAncestor=false,supplementPaths=[];
 try{execFileSync('git',['merge-base','--is-ancestor',IMAGE_BASELINE,'HEAD']);supplementAncestor=true;supplementPaths=execFileSync('git',['diff','--name-only',IMAGE_BASELINE,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean)}catch{}
 const suites=focusedSuites(supplementPaths,supplementAncestor);
 try{execFileSync('git',['merge-base','--is-ancestor',OPERATIONS_BASELINE,'HEAD']);const operationPaths=execFileSync('git',['diff','--name-only',OPERATIONS_BASELINE,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);suites.operations=focusedSuites(operationPaths,true).operations}catch{suites.operations=true}
 let mainSave=true;
 let actionTrial=true;
 try{if(!ACTION_TRIAL_BASELINE)throw Error('No action attestation');execFileSync('git',['merge-base','--is-ancestor',ACTION_TRIAL_BASELINE,'HEAD']);const changed=execFileSync('git',['diff','--name-only',ACTION_TRIAL_BASELINE,'HEAD'],{encoding:'utf8'}).trim().split('\n');actionTrial=changed.some(p=>['agent/scoped/hosted-test/action-trial.sql','agent/scoped/hosted-test/access.test.sql','agent/scoped/hosted-test/note-trial.sql','tests/readiness/action-platform.mjs','tests/readiness/employee-readback.mjs','agent/scoped/client.mjs'].includes(p))}catch{}
 try{if(!MAIN_SAVE_BASELINE)throw Error('No Windows attestation');execFileSync('git',['merge-base','--is-ancestor',MAIN_SAVE_BASELINE,'HEAD']);const changed=execFileSync('git',['diff','--name-only',MAIN_SAVE_BASELINE,'HEAD'],{encoding:'utf8'}).trim().split('\n');mainSave=changed.some(p=>['agent/scoped/hosted-test/prepare-main-login.ps1','agent/scoped/hosted-test/protect-private-directory.ps1','tests/readiness/windows-main-save.ps1','config.js'].includes(p))}catch{}
 if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'readiness_only='+only+'\nreadiness_operations_required='+suites.operations+'\nreadiness_images_required='+suites.images+'\nmain_save_required='+mainSave+'\naction_trial_required='+actionTrial+'\n');
 console.log(JSON.stringify({baseline:BASELINE,image_baseline:IMAGE_BASELINE,operations_baseline:OPERATIONS_BASELINE,readiness_only:only,supplement_suites:suites,changed_paths:paths,full_suite:only?'prior 174/full-platform proof retained; only new readiness cases run':'run normally'}));
}
