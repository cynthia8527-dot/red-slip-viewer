begin;
set local lock_timeout='5s';
do $guard$
begin
 if (select count(*) from test_guard.project_identity)<>1 or not exists(select 1 from test_guard.project_identity where project_ref='zfcsuxihpakrsohvcwlr') then raise exception 'Wrong TEST identity'; end if;
 if exists(select 1 from storage.buckets where id='factory-photos') or not exists(select 1 from storage.buckets where id='factory-photos-test' and not public and file_size_limit=10485760) then raise exception 'Wrong TEST bucket'; end if;
end
$guard$;
-- Candidate only. No enrollment. Apply first to a disposable full Supabase project.
-- Existing employee policies, role helpers and Edge functions remain untouched.
create table private.factory_agent_access (
 user_id uuid primary key references auth.users(id), enabled boolean not null default false,
 scopes text[] not null default '{}', approval_reference text not null check(length(btrim(approval_reference))>0),
 check(scopes <@ array['read','photo.read','vendor.create','vendor.update','product.create','product.update','price.create','price.replace','shipment.create','shipment.update','photo.product.upload','photo.shipment.upload']::text[])
);
alter table private.factory_agent_access enable row level security;
revoke all on private.factory_agent_access from public,anon,authenticated,service_role;
create table private.factory_agent_requests (
 user_id uuid not null references auth.users(id), request_id uuid not null, operation jsonb not null,
 result jsonb not null, primary key(user_id,request_id)
);
alter table private.factory_agent_requests enable row level security;
revoke all on private.factory_agent_requests from public,anon,authenticated,service_role;
create table private.factory_agent_photos (
 user_id uuid not null references auth.users(id), request_id uuid not null, kind text not null check(kind in ('product','shipment')),
 record_id uuid not null, path text not null unique, previous_path text, sha256 text not null, content_type text not null,
 state text not null default 'ready' check(state in ('ready','linked','retired')), primary key(user_id,request_id)
);
alter table private.factory_agent_photos enable row level security;
revoke all on private.factory_agent_photos from public,anon,authenticated,service_role;
create function private.guard_factory_agent_identity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_schema='public' then
  if exists(select 1 from private.factory_agent_access where user_id=new.user_id) then raise exception using errcode='23514',message='Dedicated agent cannot become an employee'; end if;
 elsif exists(select 1 from public.profiles where user_id=new.user_id) then raise exception using errcode='23514',message='Employee cannot enroll as dedicated agent'; end if;
 return new;
end $$;
revoke all on function private.guard_factory_agent_identity() from public,anon,authenticated,service_role;
create trigger factory_agent_profile_guard before insert or update on public.profiles for each row execute function private.guard_factory_agent_identity();
create trigger factory_agent_access_guard before insert or update on private.factory_agent_access for each row execute function private.guard_factory_agent_identity();
create function private.factory_agent_has_scope(p_scope text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.factory_agent_access a where a.user_id=(select auth.uid()) and a.enabled and p_scope=any(a.scopes)
 and not exists(select 1 from public.profiles p where p.user_id=a.user_id));
$$;
revoke all on function private.factory_agent_has_scope(text) from public,anon;
grant execute on function private.factory_agent_has_scope(text) to authenticated;
create function public.factory_agent_status() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('enabled',enabled,'scopes',scopes) from private.factory_agent_access a where a.user_id=(select auth.uid()) and not exists(select 1 from public.profiles p where p.user_id=a.user_id)), '{"enabled":false,"scopes":[]}'::jsonb);
$$;
revoke all on function public.factory_agent_status() from public,anon;
grant execute on function public.factory_agent_status() to authenticated;
-- Only SELECT business policies; all mutations must pass the scoped transaction below.
create policy factory_agent_read on public.vendors for select to authenticated using((select private.factory_agent_has_scope('read')));
create policy factory_agent_read on public.products for select to authenticated using((select private.factory_agent_has_scope('read')));
create policy factory_agent_read on public.vendor_prices for select to authenticated using((select private.factory_agent_has_scope('read')));
create policy factory_agent_read on public.shipments for select to authenticated using((select private.factory_agent_has_scope('read')) and not is_demo);
create policy factory_agent_read on public.shipment_photos for select to authenticated using((select private.factory_agent_has_scope('read')) and exists(select 1 from public.shipments s where s.id=shipment_photos.shipment_id and not s.is_demo));
create policy factory_agent_read on public.intake_groups for select to authenticated using((select private.factory_agent_has_scope('read')) and not is_demo);
create function private.factory_agent_photo_permission(p_path text,p_mode text) returns boolean language sql stable security definer set search_path='' as $$
 select case when p_mode='insert' then exists(select 1 from private.factory_agent_photos r where r.path=p_path and r.user_id=(select auth.uid()) and r.state='ready' and private.factory_agent_has_scope('photo.'||r.kind||'.upload'))
 when p_mode='delete' then exists(select 1 from private.factory_agent_photos r where r.path=p_path and r.user_id=(select auth.uid()) and r.state='retired')
   and not exists(select 1 from public.products where reference_photo_path=p_path) and not exists(select 1 from public.shipment_photos where storage_path=p_path)
 else (private.factory_agent_has_scope('photo.read') and (exists(select 1 from public.products where reference_photo_path=p_path) or exists(select 1 from public.shipment_photos f join public.shipments s on s.id=f.shipment_id where f.storage_path=p_path and not s.is_demo)))
 or exists(select 1 from private.factory_agent_photos r where r.path=p_path and r.user_id=(select auth.uid()) and (r.state='retired' or (r.state='ready' and private.factory_agent_has_scope('photo.'||r.kind||'.upload')))) end;
$$;
revoke all on function private.factory_agent_photo_permission(text,text) from public,anon;
grant execute on function private.factory_agent_photo_permission(text,text) to authenticated;
create policy factory_agent_photo_read on storage.objects for select to authenticated using(bucket_id='factory-photos-test' and private.factory_agent_photo_permission(name,'read'));
create policy factory_agent_photo_insert on storage.objects for insert to authenticated with check(bucket_id='factory-photos-test' and private.factory_agent_photo_permission(name,'insert'));
create policy factory_agent_photo_cleanup on storage.objects for delete to authenticated using(bucket_id='factory-photos-test' and private.factory_agent_photo_permission(name,'delete'));
-- Only paths reserved by this dedicated entry are affected. Coordinate legacy
-- linkers with cancellation, so an old employee API cannot relink a retired stage.
create function private.guard_factory_agent_photo_path() returns trigger language plpgsql security definer set search_path='' as $$
declare p text; phase text;
begin
 p:=case when tg_table_name='products' then to_jsonb(new)->>'reference_photo_path' else to_jsonb(new)->>'storage_path' end;
 if p is null then return new; end if;
 select state into phase from private.factory_agent_photos where path=p for share;
 if found and phase='retired' then raise exception using errcode='22023',message='Dedicated staged photo path is retired'; end if;
 return new;
end $$;
revoke all on function private.guard_factory_agent_photo_path() from public,anon,authenticated,service_role;
create trigger factory_agent_product_photo_guard after insert or update of reference_photo_path on public.products for each row execute function private.guard_factory_agent_photo_path();
create trigger factory_agent_shipment_photo_guard after insert or update of storage_path on public.shipment_photos for each row execute function private.guard_factory_agent_photo_path();
-- A revoked user may retire ONLY its own unlinked staged file for compensating cleanup.
-- Retirement commits before Storage deletion and forever prevents relinking the path.
create function public.factory_agent_cancel_photo(p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare r private.factory_agent_photos%rowtype;
begin
 perform set_config('lock_timeout','5s',true);
 select * into r from private.factory_agent_photos where user_id=auth.uid() and request_id=p_request_id for update;
 if not found then raise exception using errcode='42501',message='No owned staged photo'; end if;
 if r.state='linked' or exists(select 1 from public.products where reference_photo_path=r.path) or exists(select 1 from public.shipment_photos where storage_path=r.path) then raise exception using errcode='22023',message='Linked photo cannot be cancelled'; end if;
 update private.factory_agent_photos set state='retired' where user_id=r.user_id and request_id=r.request_id;
 return jsonb_build_object('storage_path',r.path,'retired',true);
end $$;
revoke all on function public.factory_agent_cancel_photo(uuid) from public,anon;
grant execute on function public.factory_agent_cancel_photo(uuid) to authenticated;

create function public.factory_agent_execute(p_operation jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare
 a private.factory_agent_access%rowtype; r private.factory_agent_requests%rowtype; ph private.factory_agent_photos%rowtype;
 act text:=p_operation->>'action'; scope text; rid uuid:=(p_operation->>'request_id')::uuid; id uuid:=(p_operation->>'id')::uuid;
 d jsonb:=p_operation->'data'; fields text[]; k text; tab text; old jsonb; merged jsonb; result jsonb; assignment text;
 v public.vendors%rowtype; pr public.products%rowtype; price public.vendor_prices%rowtype; current_price public.vendor_prices%rowtype;
 eff date; day date:=(clock_timestamp() at time zone 'Asia/Taipei')::date; cnt integer; group_id uuid; patch jsonb;
 path text; extension text; shipped boolean; fingerprint text;
begin
 perform set_config('lock_timeout','5s',true);
 -- Lock the grant row before doing anything, including replay. Revocation waits for
 -- an in-flight transaction; after revocation commits, no new/replayed write succeeds.
 select * into a from private.factory_agent_access where user_id=auth.uid() for update;
 scope:=case when act in ('photo.prepare','photo.upload') then 'photo.'||(p_operation->>'kind')||'.upload' else act end;
 if not found or not a.enabled or scope is null or not(scope=any(a.scopes)) or exists(select 1 from public.profiles where user_id=a.user_id) then raise exception using errcode='42501',message='Dedicated action not granted'; end if;
 if rid is null then raise exception using errcode='22023',message='request_id required'; end if;
 if jsonb_typeof(p_operation)<>'object' or exists(select 1 from jsonb_object_keys(p_operation) t(key) where key<>all(array['action','request_id','id','expected_updated_at','data','kind','previous_storage_path','sha256','content_type'])) then raise exception using errcode='22023',message='Unsupported operation field'; end if;
 -- Short transaction lock also covers legacy price writers that do not take our grant lock.
 if act in ('price.create','price.replace','product.create','shipment.create','shipment.update') then lock table public.vendor_prices in share row exclusive mode; end if;
 if act='photo.prepare' then
  if id is null or (p_operation->>'sha256') !~ '^[0-9a-f]{64}$' or p_operation->>'sha256' is null then raise exception using errcode='22023',message='Photo identity required'; end if;
  extension:=case p_operation->>'content_type' when 'image/png' then 'png' when 'image/jpeg' then 'jpg' when 'image/webp' then 'webp' end;
  if extension is null then raise exception using errcode='22023',message='Unsupported photo content type'; end if;
  path:=case p_operation->>'kind' when 'product' then 'products/' when 'shipment' then 'shipments/' else null end||id||'/agent-'||rid||'-'||(p_operation->>'sha256')||'.'||extension;
  if path is null then raise exception using errcode='22023',message='Unsupported photo kind'; end if;
  if p_operation->>'kind'='product' then
   select * into pr from public.products where products.id=id for update;
   if not found or not pr.is_active or (pr.reference_photo_path is distinct from (p_operation->>'previous_storage_path') and pr.reference_photo_path is distinct from path) then raise exception using errcode='40001',message='Product photo changed'; end if;
  elsif not exists(select 1 from public.shipments s where s.id=id and not s.is_demo and s.voided_at is null) then raise exception using errcode='22023',message='Active shipment required'; end if;
  insert into private.factory_agent_photos(user_id,request_id,kind,record_id,path,previous_path,sha256,content_type) values(a.user_id,rid,p_operation->>'kind',id,path,p_operation->>'previous_storage_path',p_operation->>'sha256',p_operation->>'content_type') on conflict(user_id,request_id) do nothing;
  select * into ph from private.factory_agent_photos where user_id=a.user_id and request_id=rid for update;
  if ph.path<>path or ph.previous_path is distinct from (p_operation->>'previous_storage_path') or ph.state='retired' then raise exception using errcode='22023',message='Photo request reused or retired'; end if;
  return jsonb_build_object('storage_path',path,'state',ph.state);
 end if;
 select * into r from private.factory_agent_requests where user_id=a.user_id and request_id=rid;
 if found then
  if r.operation<>p_operation then raise exception using errcode='22023',message='Request ID reused with different operation'; end if;
  return r.result||jsonb_build_object('replayed',true);
 end if;
 if act='photo.upload' then
  select * into ph from private.factory_agent_photos where user_id=a.user_id and request_id=rid for update;
  if not found or ph.state<>'ready' or ph.record_id<>id or ph.kind<>p_operation->>'kind' or ph.sha256 is distinct from (p_operation->>'sha256') or ph.content_type is distinct from (p_operation->>'content_type') then raise exception using errcode='22023',message='No matching ready photo'; end if;
  if not exists(select 1 from storage.objects where bucket_id='factory-photos-test' and name=ph.path) then raise exception using errcode='22023',message='Uploaded photo missing'; end if;
  if ph.kind='product' then
   select * into pr from public.products where products.id=id for update;
   if not found or not pr.is_active or (pr.reference_photo_path is distinct from ph.previous_path and pr.reference_photo_path is distinct from ph.path) then raise exception using errcode='40001',message='Product photo changed'; end if;
   update public.products set reference_photo_path=ph.path where products.id=id returning to_jsonb(products.*) into merged;
   result:=jsonb_build_object('product',merged,'storage_path',ph.path);
  else
   perform 1 from public.shipments s where s.id=id and not s.is_demo and s.voided_at is null for update;
   if not found then raise exception using errcode='22023',message='Active shipment required'; end if;
   select to_jsonb(f.*) into merged from public.shipment_photos f where f.shipment_id=id and f.storage_path=ph.path;
   if not found then insert into public.shipment_photos(shipment_id,storage_path) values(id,ph.path) returning to_jsonb(shipment_photos.*) into merged; end if;
   result:=jsonb_build_object('photo',merged,'storage_path',ph.path);
  end if;
  update private.factory_agent_photos set state='linked' where user_id=a.user_id and request_id=rid;
 else
  fields:=case act
   when 'vendor.create' then array['code','short_name','invoice_title','billing_mode','tax_id','contact_name','phone','fax','email','address','billing_address','note','source_note','is_active','is_hidden']
   when 'vendor.update' then array['code','short_name','invoice_title','billing_mode','tax_id','contact_name','phone','fax','email','address','billing_address','note','source_note','is_active','is_hidden']
   when 'product.create' then array['name','material','standard_process','process_notes','vendor_id','unit_price','minimum_charge','unit','vendor_process','price_note','effective_date']
   when 'product.update' then array['name','material','standard_process','process_notes','is_active']
   when 'price.create' then array['vendor_id','product_id','unit_price','minimum_charge','unit','process_name','effective_date','note']
   when 'price.replace' then array['unit_price','minimum_charge','unit','process_name','effective_date','note']
   when 'shipment.create' then array['vendor_id','product_id','material','process','boxes','weight_kg','weigh_at','location','status','due_date','urgent','note','batch_label','cannot_mix','intake_group_label','received_date']
   when 'shipment.update' then array['vendor_id','product_id','material','process','boxes','weight_kg','weigh_at','location','status','due_date','urgent','note','batch_label','cannot_mix','intake_group_label','received_date'] end;
  if fields is null or jsonb_typeof(d) is distinct from 'object' or d='{}' or exists(select 1 from jsonb_object_keys(d) t(key) where key<>all(fields)) then raise exception using errcode='22023',message='Unsupported or empty action data'; end if;
  if act like '%.update' or act='price.replace' then
   tab:=case act when 'vendor.update' then 'vendors' when 'product.update' then 'products' when 'shipment.update' then 'shipments' when 'price.replace' then 'vendor_prices' end;
   execute format('select to_jsonb(t.*) from public.%I t where id=$1 for update',tab) into old using id;
   if old is null then raise exception using errcode='22023',message='Record not found'; end if;
   if (p_operation->>'expected_updated_at') is null or (old->>'updated_at')::timestamptz<>(p_operation->>'expected_updated_at')::timestamptz then raise exception using errcode='40001',message='Record changed; reread before editing'; end if;
  end if;
  if act in ('vendor.create','vendor.update','product.update') then
   tab:=case when act='product.update' then 'products' else 'vendors' end;
   if (d ? 'short_name' and nullif(btrim(d->>'short_name'),'') is null) or (d ? 'name' and nullif(btrim(d->>'name'),'') is null) then raise exception using errcode='22023',message='Name cannot be empty'; end if;
   if act='vendor.create' then
    if nullif(btrim(d->>'short_name'),'') is null then raise exception using errcode='22023',message='short_name required'; end if;
    select string_agg(format('%I',key),',') into assignment from jsonb_object_keys(d) t(key);
    execute format('insert into public.%I(id,%s) select $1,%s from jsonb_populate_record(null::public.%I,$2) returning to_jsonb(%I.*)',tab,assignment,assignment,tab,tab) into merged using rid,d;
   else
    select string_agg(format('%1$I=x.%1$I',key),',') into assignment from jsonb_object_keys(d) t(key);
    execute format('update public.%I t set %s,updated_at=clock_timestamp() from jsonb_populate_record(null::public.%I,$2) x where t.id=$1 returning to_jsonb(t.*)',tab,assignment,tab) into merged using id,old||d;
   end if;
   result:=jsonb_build_object('record',merged);
  elsif act in ('product.create','price.create','price.replace') then
   if act='price.replace' then merged:=old||d; else merged:=d; end if;
   if coalesce(merged->>'effective_date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception using errcode='22023',message='ISO effective date required'; end if;
   eff:=(merged->>'effective_date')::date;
   if eff is null or (merged->>'unit_price') is null or (merged->>'unit_price')::numeric<0 or (merged->>'unit_price')::numeric::text in ('NaN','Infinity','-Infinity') or (merged->>'minimum_charge')::numeric::text in ('NaN','Infinity','-Infinity') or (merged->>'minimum_charge')::numeric<0 or coalesce(btrim(merged->>'unit'),'kg')='' then raise exception using errcode='22023',message='Valid price/date/unit required'; end if;
   -- Serialize new/replaced periods per product, including competing dedicated identities.
   select * into pr from public.products where products.id=(merged->>'product_id')::uuid for update;
   if act='product.create' then
    if nullif(btrim(d->>'name'),'') is null then raise exception using errcode='22023',message='name required'; end if;
    insert into public.products(id,name,material,standard_process,process_notes) values(rid,d->>'name',d->>'material',d->>'standard_process',d->>'process_notes') returning * into pr;
   elsif not found or not pr.is_active then raise exception using errcode='22023',message='Active product required'; end if;
   select * into v from public.vendors where vendors.id=(merged->>'vendor_id')::uuid for share;
   if not found or not v.is_active or coalesce((to_jsonb(v)->>'is_hidden')::boolean,false) then raise exception using errcode='22023',message='Active visible vendor required'; end if;
   if act='price.replace' then
    if eff<=(old->>'effective_date')::date or ((old->>'end_date') is not null and eff>(old->>'end_date')::date) then raise exception using errcode='22023',message='Invalid replacement date'; end if;
    update public.vendor_prices set end_date=eff-1 where vendor_prices.id=id;
   end if;
   if exists(select 1 from public.vendor_prices p where p.product_id=pr.id and p.vendor_id=v.id and (act<>'price.replace' or p.id<>id) and coalesce(p.end_date,'infinity'::date)>=eff) then raise exception using errcode='22023',message='Overlapping price period'; end if;
   insert into public.vendor_prices(id,vendor_id,vendor_name,product_id,unit_price,minimum_charge,unit,process_name,effective_date,end_date,note)
   values(gen_random_uuid(),v.id,v.short_name,pr.id,(merged->>'unit_price')::numeric,(merged->>'minimum_charge')::numeric,coalesce(btrim(merged->>'unit'),'kg'),coalesce(merged->>'process_name',merged->>'vendor_process'),eff,case when act='price.replace' then (old->>'end_date')::date else null end,coalesce(merged->>'note',merged->>'price_note')) returning * into price;
   result:=case when act='product.create' then jsonb_build_object('product',to_jsonb(pr),'price',to_jsonb(price)) else jsonb_build_object('record',to_jsonb(price)) end;
  else
   merged:='{"urgent":false,"cannot_mix":false}'::jsonb||coalesce(old,'{}')||d;
   if coalesce((old->>'is_demo')::boolean,false) or old->>'voided_at' is not null then raise exception using errcode='22023',message='Active real shipment required'; end if;
   if old->>'status'='已出貨' and (d ?| array['vendor_id','product_id','weight_kg']) then raise exception using errcode='22023',message='Shipped terms need separate history review'; end if;
   select * into v from public.vendors where vendors.id=(merged->>'vendor_id')::uuid for share;
   if not found or not v.is_active or coalesce((to_jsonb(v)->>'is_hidden')::boolean,false) then raise exception using errcode='22023',message='Active visible vendor required'; end if;
   select * into pr from public.products where products.id=(merged->>'product_id')::uuid for share;
   if not found or not pr.is_active then raise exception using errcode='22023',message='Active product required'; end if;
   merged:=merged||jsonb_build_object('vendor_name',v.short_name,'item_name',pr.name,'status',coalesce(merged->>'status','未開始'),'location',coalesce(merged->>'location','蘆洲'),'is_demo',false);
   if merged->>'weight_kg' is not null and ((merged->>'weight_kg')::numeric<0 or (merged->>'weight_kg')::numeric::text in ('NaN','Infinity','-Infinity')) then raise exception using errcode='22023',message='Finite nonnegative weight required'; end if;
   shipped:=merged->>'status'='已出貨';
   if shipped and coalesce(old->>'status','')<>'已出貨' then
    select count(*) into cnt from public.vendor_prices p where p.vendor_id=v.id and p.product_id=pr.id and coalesce(p.effective_date,'-infinity'::date)<=day and coalesce(p.end_date,'infinity'::date)>=day;
    if cnt<>1 or merged->>'weight_kg' is null or (merged->>'weight_kg')::numeric<0 then raise exception using errcode='22023',message='Exactly one effective price and shipping weight required'; end if;
    select * into current_price from public.vendor_prices p where p.vendor_id=v.id and p.product_id=pr.id and coalesce(p.effective_date,'-infinity'::date)<=day and coalesce(p.end_date,'infinity'::date)>=day for share;
    if lower(btrim(current_price.unit)) not in ('kg','公斤','千克') then raise exception using errcode='22023',message='Unsupported shipping unit'; end if;
    merged:=merged||jsonb_build_object('shipped_at',clock_timestamp(),'unit_price_snapshot',current_price.unit_price,'unit_snapshot',current_price.unit,'minimum_charge_snapshot',current_price.minimum_charge,'calculated_amount_snapshot',round(greatest(current_price.unit_price*(merged->>'weight_kg')::numeric,coalesce(current_price.minimum_charge,0))));
   elsif not shipped then merged:=merged||'{"shipped_at":null,"unit_price_snapshot":null,"unit_snapshot":null,"minimum_charge_snapshot":null,"calculated_amount_snapshot":null}'::jsonb; end if;
   if act='shipment.create' then
    fingerprint:=encode(extensions.digest(convert_to(jsonb_build_object('actor',a.user_id,'operation',p_operation)::text,'UTF8'),'sha256'),'hex');
    result:=public.create_shipment_idempotent(merged,d->>'intake_group_label',coalesce((d->>'received_date')::date,day),rid,fingerprint);
    result:=jsonb_build_object('shipment',result->'shipment');
   else
    patch:=merged||jsonb_build_object('updated_at',clock_timestamp());
    group_id:=(old->>'intake_group_id')::uuid;
    if d ? 'intake_group_label' then group_id:=null; end if;
    result:=jsonb_build_object('shipment',public.update_shipment_with_group(id,patch,group_id,d->>'intake_group_label',coalesce((d->>'received_date')::date,day)));
   end if;
  end if;
 end if;
 result:=result||jsonb_build_object('replayed',false);
 insert into private.factory_agent_requests(user_id,request_id,operation,result) values(a.user_id,rid,p_operation,result);
 return result;
end $$;
revoke all on function public.factory_agent_execute(jsonb) from public,anon;
grant execute on function public.factory_agent_execute(jsonb) to authenticated;

commit;
