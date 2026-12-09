-- READ ONLY. Use the already verified original main project connection.
select n.nspname,c.relname,c.relkind from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname='private' and c.relname in ('factory_agent_access','factory_agent_requests','factory_agent_photos');
select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) as arguments
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where p.proname in ('factory_agent_execute','factory_agent_status','factory_agent_cancel_photo','factory_agent_has_scope','factory_agent_photo_permission','guard_factory_agent_identity','guard_factory_agent_photo_path');
select schemaname,tablename,policyname,cmd,roles from pg_catalog.pg_policies where policyname like 'factory_agent_%';
select md5(string_agg(concat_ws('|',schemaname,tablename,policyname,cmd,roles::text,qual,with_check),',' order by schemaname,tablename,policyname)) as original_policy_fingerprint
from pg_catalog.pg_policies where schemaname in ('public','storage') and policyname not like 'factory_agent_%';
select count(*) as employee_count,md5(string_agg(user_id::text||role||active::text,',' order by user_id)) as employee_fingerprint from public.profiles;
select md5(string_agg(pg_get_functiondef(p.oid),',' order by p.proname)) as existing_role_helper_fingerprint
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='private' and p.proname in ('is_factory_admin','is_active_factory_user');
select id,public,file_size_limit from storage.buckets where id='factory-photos';
