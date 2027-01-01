begin;
set local lock_timeout='5s';
-- TEST only. Installs empty controls; does not enroll/enable, write business data,
-- change staff permissions or reset the completed one-note trial.
do $guard$
begin
 if (select count(*) from test_guard.project_identity)<>1 or not exists(select 1 from test_guard.project_identity where project_ref='zfcsuxihpakrsohvcwlr') then raise exception 'Wrong TEST identity'; end if;
 if exists(select 1 from storage.buckets where id='factory-photos') or not exists(select 1 from storage.buckets where id='factory-photos-test' and not public) then raise exception 'Wrong TEST bucket'; end if;
 if not exists(select 1 from private.factory_note_trial_limits l join private.factory_agent_access a using(user_id) where l.user_id='955fcdd0-40e6-4d9a-b4f6-ac5d11e9ade0' and l.phase='restored' and not a.enabled and a.scopes=array['vendor.update']::text[]) then raise exception 'Completed disabled note trial required'; end if;
 if exists(select 1 from public.profiles where user_id='955fcdd0-40e6-4d9a-b4f6-ac5d11e9ade0') then raise exception 'Dedicated nonemployee required'; end if;
 if (select md5(prosrc) from pg_proc where oid='public.factory_agent_execute(jsonb)'::regprocedure)<>'e9254a566642570c77b40680a6976785' or (select md5(prosrc) from pg_proc where oid='private.guard_factory_note_trial_config()'::regprocedure)<>'5732f4215c70a99cf12f9a95074a8d42' or (select md5(prosrc) from pg_proc where oid='private.guard_factory_note_trial_vendor()'::regprocedure)<>'1c92457847242d9f568a94922a501be4' then raise exception 'Original TEST functions changed'; end if;
end $guard$;
create table private.factory_action_trial_runs(
 user_id uuid primary key references auth.users(id) check(user_id='955fcdd0-40e6-4d9a-b4f6-ac5d11e9ade0'),
 enabled boolean not null default false, prefix text not null unique check(prefix ~ '^AGENTACTION_[a-z0-9]{8,32}$'),
 expires_at timestamptz not null check(expires_at<=clock_timestamp()+interval '2 hours'), approval_reference text not null check(length(btrim(approval_reference))>0)
);
create table private.factory_action_trial_permits(
 user_id uuid not null references private.factory_action_trial_runs(user_id),request_id uuid not null,
 operation jsonb not null check(jsonb_typeof(operation)='object'),primary key(user_id,request_id),
 check(operation->>'request_id'=request_id::text)
);
create table private.factory_action_trial_objects(
 user_id uuid not null references private.factory_action_trial_runs(user_id),entity text not null check(entity in ('vendors','products','vendor_prices','shipments','shipment_photos','intake_groups')),id uuid not null,
 primary key(user_id,entity,id)
);
create table private.factory_action_trial_context(
 backend integer not null,transaction_id bigint not null,user_id uuid not null,request_id uuid not null,scope text not null,
 primary key(backend,transaction_id,user_id),foreign key(user_id,request_id) references private.factory_action_trial_permits(user_id,request_id)
);
alter table private.factory_action_trial_runs enable row level security;
alter table private.factory_action_trial_permits enable row level security;
alter table private.factory_action_trial_objects enable row level security;
alter table private.factory_action_trial_context enable row level security;
revoke all on private.factory_action_trial_runs,private.factory_action_trial_permits,private.factory_action_trial_objects,private.factory_action_trial_context from public,anon,authenticated,service_role;
create function private.guard_factory_action_trial_audit() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_table_name='factory_action_trial_permits' then raise exception using errcode='23514',message='Saved TEST permits are immutable audit'; end if;
 if tg_op='DELETE' or (new.user_id,new.prefix,new.approval_reference) is distinct from (old.user_id,old.prefix,old.approval_reference) or (old.enabled and new.expires_at>old.expires_at) then raise exception using errcode='23514',message='TEST run identity/prefix cannot change or active lifetime extend'; end if;
 return new;
end $$;
revoke all on function private.guard_factory_action_trial_audit() from public,anon,authenticated,service_role;
create trigger factory_action_trial_permit_audit before update or delete on private.factory_action_trial_permits for each row execute function private.guard_factory_action_trial_audit();
create trigger factory_action_trial_run_audit before update or delete on private.factory_action_trial_runs for each row execute function private.guard_factory_action_trial_audit();
create function private.factory_action_trial_live() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.factory_action_trial_runs r join private.factory_agent_access a using(user_id) where r.user_id=(select auth.uid()) and r.enabled and r.expires_at>clock_timestamp() and a.enabled and not exists(select 1 from public.profiles p where p.user_id=r.user_id));
$$;
create function private.factory_action_trial_context_scope(p_user uuid,p_scopes text[]) returns boolean language sql stable security definer set search_path='' as $$
 select p_user=(select auth.uid()) and private.factory_action_trial_live() and exists(select 1 from private.factory_action_trial_context c where c.backend=pg_backend_pid() and c.transaction_id=txid_current() and c.user_id=p_user and p_scopes=array[c.scope]::text[]);
$$;
revoke all on function private.factory_action_trial_context_scope(uuid,text[]) from public,anon,authenticated,service_role;
revoke all on function private.factory_action_trial_live() from public,anon;
grant execute on function private.factory_action_trial_live() to authenticated;
-- Preserve legacy checks verbatim except a private, transaction-local exact-operation context.
do $patch$
declare definition text; needle text;
begin
 select pg_get_functiondef('private.guard_factory_note_trial_config()'::regprocedure) into definition;
 needle:='if exists(select 1 from private.factory_note_trial_limits where user_id=new.user_id) and not(new.scopes <@ array[''vendor.update'']::text[])';
 if position(needle in definition)=0 then raise exception 'Config guard source mismatch'; end if;
 execute replace(definition,needle,'if not private.factory_action_trial_context_scope(new.user_id,new.scopes) and exists(select 1 from private.factory_note_trial_limits where user_id=new.user_id) and not(new.scopes <@ array[''vendor.update'']::text[])');
 select pg_get_functiondef('private.guard_factory_note_trial_vendor()'::regprocedure) into definition;
 needle:=E'begin\n select * into l';
 if position(needle in definition)=0 then raise exception 'Vendor guard source mismatch'; end if;
 execute replace(definition,needle,E'begin\n if private.factory_action_trial_context_scope((select auth.uid()),array[case when tg_op=''INSERT'' then ''vendor.create'' when tg_op=''UPDATE'' then ''vendor.update'' else '''' end]::text[]) then return new; end if;\n select * into l');
end $patch$;
alter function public.factory_agent_execute(jsonb) set schema private;
alter function private.factory_agent_execute(jsonb) rename to factory_action_trial_base;
revoke all on function private.factory_action_trial_base(jsonb) from public,anon,authenticated,service_role;
create function public.factory_agent_execute(p_operation jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare uid uuid:=auth.uid();a private.factory_agent_access%rowtype;r private.factory_action_trial_runs%rowtype;expected jsonb;normalized jsonb:=p_operation;result jsonb;act text;scope text;entity text;target uuid;rid uuid;
begin
 if uid is distinct from '955fcdd0-40e6-4d9a-b4f6-ac5d11e9ade0'::uuid then return private.factory_action_trial_base(p_operation); end if;
 select * into a from private.factory_agent_access where user_id=uid for update;
 if not found or not a.enabled or a.scopes<>array['vendor.update']::text[] or not private.factory_action_trial_live() then raise exception using errcode='42501',message='Exact TEST action trial is disabled or expired'; end if;
 select * into r from private.factory_action_trial_runs where user_id=uid for share;
 rid:=(p_operation->>'request_id')::uuid;act:=p_operation->>'action';
 if act='photo.prepare' then normalized:=jsonb_set(normalized,'{action}','"photo.upload"'::jsonb); end if;
 select operation into expected from private.factory_action_trial_permits where user_id=uid and request_id=rid for share;
 if not found or normalized is distinct from expected then raise exception using errcode='42501',message='Exact saved TEST operation not permitted'; end if;
 act:=normalized->>'action';scope:=case when act='photo.upload' then 'photo.'||(normalized->>'kind')||'.upload' else act end;
 if scope<>all(array['vendor.create','vendor.update','product.create','product.update','price.create','price.replace','shipment.create','shipment.update','photo.product.upload','photo.shipment.upload']) or scope is null then raise exception using errcode='42501',message='Unsupported TEST action'; end if;
 target:=(normalized->>'id')::uuid;
 entity:=case act when 'vendor.update' then 'vendors' when 'product.update' then 'products' when 'price.replace' then 'vendor_prices' when 'shipment.update' then 'shipments' when 'photo.upload' then case normalized->>'kind' when 'product' then 'products' when 'shipment' then 'shipments' end end;
 if entity is not null and not exists(select 1 from private.factory_action_trial_objects o where o.user_id=uid and o.entity=entity and o.id=target) then raise exception using errcode='42501',message='Only records created by this TEST trial are writable'; end if;
 if act in ('vendor.create','vendor.update') and (act='vendor.create' or normalized->'data'?'short_name') and left(normalized->'data'->>'short_name',length(r.prefix)+1) is distinct from r.prefix||':' then raise exception using errcode='42501',message='Synthetic vendor prefix required'; end if;
 if act in ('product.create','product.update') and (act='product.create' or normalized->'data'?'name') and left(normalized->'data'->>'name',length(r.prefix)+1) is distinct from r.prefix||':' then raise exception using errcode='42501',message='Synthetic product prefix required'; end if;
 if (act in ('product.create','price.create','shipment.create') or normalized->'data'?'vendor_id') and not exists(select 1 from private.factory_action_trial_objects o where o.user_id=uid and o.entity='vendors' and o.id=(normalized->'data'->>'vendor_id')::uuid) then raise exception using errcode='42501',message='Trial-created vendor required'; end if;
 if (act in ('price.create','shipment.create') or normalized->'data'?'product_id') and not exists(select 1 from private.factory_action_trial_objects o where o.user_id=uid and o.entity='products' and o.id=(normalized->'data'->>'product_id')::uuid) then raise exception using errcode='42501',message='Trial-created product required'; end if;
 insert into private.factory_action_trial_context values(pg_backend_pid(),txid_current(),uid,rid,scope);
 update private.factory_agent_access set scopes=array[scope] where user_id=uid;
 result:=private.factory_action_trial_base(p_operation);
 if act='vendor.create' then insert into private.factory_action_trial_objects values(uid,'vendors',(result->'record'->>'id')::uuid) on conflict do nothing;
 elsif act='product.create' then insert into private.factory_action_trial_objects values(uid,'products',(result->'product'->>'id')::uuid),(uid,'vendor_prices',(result->'price'->>'id')::uuid) on conflict do nothing;
 elsif act in ('price.create','price.replace') then insert into private.factory_action_trial_objects values(uid,'vendor_prices',(result->'record'->>'id')::uuid) on conflict do nothing;
 elsif act in ('shipment.create','shipment.update') then
  insert into private.factory_action_trial_objects values(uid,'shipments',(result->'shipment'->>'id')::uuid) on conflict do nothing;
  if result->'shipment'->>'intake_group_id' is not null then insert into private.factory_action_trial_objects values(uid,'intake_groups',(result->'shipment'->>'intake_group_id')::uuid) on conflict do nothing; end if;
 elsif act='photo.upload' and p_operation->>'action'='photo.upload' and normalized->>'kind'='shipment' then insert into private.factory_action_trial_objects values(uid,'shipment_photos',(result->'photo'->>'id')::uuid) on conflict do nothing;
 end if;
 update private.factory_agent_access set scopes=a.scopes where user_id=uid;
 delete from private.factory_action_trial_context where backend=pg_backend_pid() and transaction_id=txid_current() and user_id=uid;
 return result;
end $$;
revoke all on function public.factory_agent_execute(jsonb) from public,anon;
grant execute on function public.factory_agent_execute(jsonb) to authenticated;
create function private.factory_action_trial_can_read(p_entity text,p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.factory_action_trial_live() and exists(select 1 from private.factory_action_trial_objects o where o.user_id=(select auth.uid()) and o.entity=p_entity and o.id=p_id);
$$;
create function private.factory_action_trial_photo(p_path text,p_insert boolean) returns boolean language sql stable security definer set search_path='' as $$
 select private.factory_action_trial_live() and exists(select 1 from private.factory_agent_photos p join private.factory_action_trial_permits m on m.user_id=p.user_id and m.request_id=p.request_id where p.user_id=(select auth.uid()) and p.path=p_path and p.state=any(case when p_insert then array['ready']::text[] else array['ready','linked']::text[] end) and m.operation->>'action'='photo.upload' and private.factory_action_trial_can_read(case p.kind when 'product' then 'products' else 'shipments' end,p.record_id));
$$;
revoke all on function private.factory_action_trial_can_read(text,uuid),private.factory_action_trial_photo(text,boolean) from public,anon;
grant execute on function private.factory_action_trial_can_read(text,uuid),private.factory_action_trial_photo(text,boolean) to authenticated;
create policy factory_agent_action_trial_read on public.vendors for select to authenticated using(private.factory_action_trial_can_read('vendors',id));
create policy factory_agent_action_trial_read on public.products for select to authenticated using(private.factory_action_trial_can_read('products',id));
create policy factory_agent_action_trial_read on public.vendor_prices for select to authenticated using(private.factory_action_trial_can_read('vendor_prices',id));
create policy factory_agent_action_trial_read on public.shipments for select to authenticated using(private.factory_action_trial_can_read('shipments',id));
create policy factory_agent_action_trial_read on public.shipment_photos for select to authenticated using(private.factory_action_trial_can_read('shipment_photos',id));
create policy factory_agent_action_trial_photo_read on storage.objects for select to authenticated using(bucket_id='factory-photos-test' and private.factory_action_trial_photo(name,false));
create policy factory_agent_action_trial_photo_insert on storage.objects for insert to authenticated with check(bucket_id='factory-photos-test' and private.factory_action_trial_photo(name,true));
notify pgrst,'reload schema';
commit;
