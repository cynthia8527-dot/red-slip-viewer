import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const sourceUrl=new URL('../access.sql',import.meta.url);
export async function prepareHostedTest(){
 const source=(await readFile(sourceUrl,'utf8')).replace(/^\uFEFF/,'').replaceAll('\r\n','\n');
 const sourceSha=createHash('sha256').update(source).digest('hex');
 if(sourceSha!=='5e6848e1584ced29e9e5af0db674a28b123d708a7880371e08df385b123766ac')throw Error('Server source changed; review and regenerate the TEST candidate');
 if((source.match(/'factory-photos'/g)||[]).length!==4)throw Error('Unexpected bucket references');
 const guard=`do $guard$\nbegin\n if (select count(*) from test_guard.project_identity)<>1 or not exists(select 1 from test_guard.project_identity where project_ref='zfcsuxihpakrsohvcwlr') then raise exception 'Wrong TEST identity'; end if;\n if exists(select 1 from storage.buckets where id='factory-photos') or not exists(select 1 from storage.buckets where id='factory-photos-test' and not public and file_size_limit=10485760) then raise exception 'Wrong TEST bucket'; end if;\nend\n$guard$;\n`;
 const compiled=source.replaceAll("'factory-photos'","'factory-photos-test'").replace("set local lock_timeout='5s';\n","set local lock_timeout='5s';\n"+guard);
 return {sql:compiled,manifest:{target_project:'zfcsuxihpakrsohvcwlr',bucket:'factory-photos-test',source_sha256:sourceSha,test_sql_sha256:createHash('sha256').update(compiled).digest('hex'),enrollment_included:false,executed_on_hosted_test:false}};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){const r=await prepareHostedTest();await writeFile(new URL('access.test.sql',import.meta.url),r.sql);await writeFile(new URL('manifest.json',import.meta.url),JSON.stringify(r.manifest,null,2)+'\n');console.log(JSON.stringify(r.manifest));}
