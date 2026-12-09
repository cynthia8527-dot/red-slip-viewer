// Only reuse the attested full-suite baseline when every executable business
// file and original test is byte-identical to it. Unknown paths fail closed.
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
// Attested 174/0/0 and fresh/recovery/volume/upgrade: runs 48212794194 / 48212794204.
export const BASELINE='8439389166a2a8885f1be5685683e41e4611184d';
export function readinessOnly(paths,ancestor){
 const exact=new Set(['.github/workflows/rebuild-platform.yml','.github/workflows/offline-tests.yml','agent/scoped/README.md','agent/VALIDATION.md','agent/WRITE_ACCEPTANCE.md']);
 return ancestor&&paths.length>0&&paths.every(p=>exact.has(p)||p.startsWith('tests/readiness/')||p.startsWith('agent/scoped/hosted-test/')||/^agent\/evidence\/readiness-[a-zA-Z0-9_.-]+$/.test(p));
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 let ancestor=false,paths=[];
 try{execFileSync('git',['merge-base','--is-ancestor',BASELINE,'HEAD']);ancestor=true;paths=execFileSync('git',['diff','--name-only',BASELINE,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean)}catch{}
 const only=readinessOnly(paths,ancestor);
 if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'readiness_only='+only+'\n');
 console.log(JSON.stringify({baseline:BASELINE,readiness_only:only,changed_paths:paths,full_suite:only?'prior 174/full-platform proof retained; only new readiness cases run':'run normally'}));
}
