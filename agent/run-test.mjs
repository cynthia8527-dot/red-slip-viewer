import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { createTestEntry, validateOperationEnvelope, TEST_PROJECT } from './test-client.mjs';
import { openTestSession } from './test-session.mjs';

// One durable JSON operation per invocation; never put passwords/tokens in it.
// Re-run the same file to recover a lost response. Failed/uncertain calls exit 1.
try {
  const file=process.argv[2];
  if(!file||![3,4].includes(process.argv.length)||(process.argv.length===4&&process.argv[3]!=='--dedicated-scoped'))throw new Error('Usage: node agent/run-test.mjs operation.json');
  let op;
  try{op=JSON.parse(await readFile(file,'utf8'));}catch(error){if(error instanceof SyntaxError)throw new Error('Operation JSON is invalid; no request sent');throw error;}
  validateOperationEnvelope(op);
  const session=await openTestSession();
  try {
    const client=createTestEntry({projectId:TEST_PROJECT,publishableKey:session.publishableKey,accessToken:session.accessToken,identityMode:process.argv[3]==='--dedicated-scoped'?'dedicated-scoped':undefined});
    // Persist an immutable operation before sending a mutation; recovery never invents a new key.
    if(!['read','photo.read'].includes(op.action)) {
      const identity=op.request_id||createHash('sha256').update(JSON.stringify(op)).digest('hex');
      if(!/^[a-z0-9-]+$/i.test(identity))throw new Error('Invalid request identity');
      const archive=resolve(import.meta.dirname,'../tests/tmp/agent-operations',identity+'.json');
      await mkdir(dirname(archive),{recursive:true,mode:0o700});
      const content=JSON.stringify(op,null,2)+'\n';
      try{await writeFile(archive,content,{flag:'wx',mode:0o600});}
      catch(error){if(error.code!=='EEXIST')throw error;if(await readFile(archive,'utf8')!==content)throw new Error('Operation key reused with changed data; inspect its saved record');}
    }
    console.log(JSON.stringify({project_id:TEST_PROJECT,...await client.execute(op)},null,2));
  } finally {
    await session.close();
  }
} catch(error) {
  // API details may contain business data: print the bounded message, never a token or full request.
  console.error(String(error.message).slice(0,500));
  console.error('If a write was sent, its result may be uncertain. Inspect the same IDs/path and rerun the same operation file; do not create a new request_id.');
  process.exitCode=1;
}
