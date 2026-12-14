begin;
set local lock_timeout='5s';
do $guard$
begin
 if (select count(*) from test_guard.project_identity)<>1 or not exists(select 1 from test_guard.project_identity where project_ref='zfcsuxihpakrsohvcwlr') then raise exception 'Wrong TEST identity'; end if;
 if exists(select 1 from storage.buckets where id='factory-photos') or not exists(select 1 from storage.buckets where id='factory-photos-test' and not public) then raise exception 'Wrong TEST bucket'; end if;
 if exists(select 1 from private.factory_agent_access) then raise exception 'Install note trial restriction before any scoped enrollment'; end if;
end $guard$;
-- Only this private row, installed before enrollment, can make a note-only
-- account. No direct authenticated access, no employee profile or role change.
create table private.factory_note_trial_limits(
 user_id uuid primary key references auth.users(id), vendor_id uuid not null,
 original_note text, trial_note text not null check(length(trial_note)>0),
 phase text not null default 'armed' check(phase in ('armed','changed','restored')),
 approval_reference text not null check(length(btrim(approval_reference))>0),
 check(original_note is distinct from trial_note)
);
alter table private.factory_note_trial_limits enable row level security;
revoke all on private.factory_note_trial_limits from public,anon,authenticated,service_role;
create function private.guard_factory_note_trial_config() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='factory_agent_access' then
  if exists(select 1 from private.factory_note_trial_limits where user_id=new.user_id) and not(new.scopes <@ array['vendor.update']::text[]) then raise exception using errcode='23514',message='Trial identity can only receive vendor.update'; end if;
 elsif tg_op='DELETE' then
  if exists(select 1 from private.factory_agent_access where user_id=old.user_id and enabled) then raise exception using errcode='23514',message='Disable trial access before changing its limit'; end if;
  return old;
 else
  if exists(select 1 from public.profiles where user_id=new.user_id) or exists(select 1 from private.factory_agent_access where user_id=new.user_id and not(scopes <@ array['vendor.update']::text[])) then raise exception using errcode='23514',message='Trial identity must be dedicated and narrowly scoped'; end if;
  if tg_op='INSERT' then
   if not exists(select 1 from public.vendors v where v.id=new.vendor_id and v.short_name like 'AGENTTEST_%' and v.note is not distinct from new.original_note) then raise exception using errcode='23514',message='Unchanged synthetic vendor required'; end if;
  elsif (new.user_id,new.vendor_id,new.original_note,new.trial_note,new.approval_reference) is distinct from (old.user_id,old.vendor_id,old.original_note,old.trial_note,old.approval_reference) and exists(select 1 from private.factory_agent_access where user_id=old.user_id and enabled) then raise exception using errcode='23514',message='Enabled trial limit is immutable'; end if;
 end if;
 return new;
end $$;
revoke all on function private.guard_factory_note_trial_config() from public,anon,authenticated,service_role;
create trigger factory_note_trial_access_guard before insert or update on private.factory_agent_access for each row execute function private.guard_factory_note_trial_config();
create trigger factory_note_trial_limit_guard before insert or update or delete on private.factory_note_trial_limits for each row execute function private.guard_factory_note_trial_config();
create function private.factory_note_trial_can_read(p_vendor_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.factory_note_trial_limits l join private.factory_agent_access a using(user_id)
 where l.user_id=(select auth.uid()) and l.vendor_id=p_vendor_id and a.enabled and a.scopes=array['vendor.update']::text[] and not exists(select 1 from public.profiles p where p.user_id=l.user_id));
$$;
revoke all on function private.factory_note_trial_can_read(uuid) from public,anon;
grant execute on function private.factory_note_trial_can_read(uuid) to authenticated;
create policy factory_note_trial_read on public.vendors for select to authenticated using(private.factory_note_trial_can_read(id));
create function private.guard_factory_note_trial_vendor() returns trigger language plpgsql security definer set search_path='' as $$
declare l private.factory_note_trial_limits%rowtype;
begin
 select * into l from private.factory_note_trial_limits where user_id=(select auth.uid()) for update;
 if not found then if tg_op='DELETE' then return old; else return new; end if; end if;
 if tg_op<>'UPDATE' then raise exception using errcode='42501',message='Trial account only changes a note'; end if;
 if old.id<>l.vendor_id or new.id<>l.vendor_id or (to_jsonb(new)-array['note','updated_at']) is distinct from (to_jsonb(old)-array['note','updated_at']) then raise exception using errcode='42501',message='Trial is limited to one vendor note'; end if;
 if l.phase='armed' and old.note is not distinct from l.original_note and new.note is not distinct from l.trial_note then
  update private.factory_note_trial_limits set phase='changed' where user_id=l.user_id;
 elsif l.phase='changed' and old.note is not distinct from l.trial_note and new.note is not distinct from l.original_note then
  update private.factory_note_trial_limits set phase='restored' where user_id=l.user_id;
 else raise exception using errcode='42501',message='Trial only permits one change then restoration'; end if;
 return new;
end $$;
revoke all on function private.guard_factory_note_trial_vendor() from public,anon,authenticated,service_role;
create trigger factory_note_trial_vendor_guard before insert or update or delete on public.vendors for each row execute function private.guard_factory_note_trial_vendor();
commit;
