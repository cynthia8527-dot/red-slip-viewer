-- Dedicated Auth identity, without an employee profile. No staff/admin grants.
-- Deliberately not in automatic migrations. Apply only to the approved project.
-- This creates no enabled identity and changes no existing employee policy.
begin;
create table private.factory_readonly_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  approval_reference text not null check(length(approval_reference)>0),
  created_at timestamptz not null default now()
);
alter table private.factory_readonly_access enable row level security;
revoke all on private.factory_readonly_access from public, anon, authenticated, service_role;

create function private.is_factory_readonly_user() returns boolean
language sql stable security definer set search_path='' as $$
  select exists (select 1 from private.factory_readonly_access r
    where r.user_id=(select auth.uid()) and r.enabled)
    and not exists (select 1 from public.profiles p where p.user_id=(select auth.uid()));
$$;
revoke all on function private.is_factory_readonly_user() from public,anon,service_role;
grant execute on function private.is_factory_readonly_user() to authenticated;

-- Refuse adding an employee profile to this identity, including after revocation.
-- Existing Edge write handlers require an active profile, so they stay inaccessible.
create function private.guard_factory_readonly_identity() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_schema='public' then
    if exists(select 1 from private.factory_readonly_access r where r.user_id=new.user_id) then
      raise exception 'Dedicated readonly identity cannot have an employee profile' using errcode='23514';
    end if;
  else
    if exists(select 1 from public.profiles p where p.user_id=new.user_id) then
      raise exception 'Readonly access requires an identity without an employee profile' using errcode='23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_factory_readonly_identity() from public,anon,authenticated,service_role;
create trigger factory_readonly_profile_guard before insert or update on public.profiles
for each row execute function private.guard_factory_readonly_identity();
create trigger factory_readonly_access_guard before insert or update on private.factory_readonly_access
for each row execute function private.guard_factory_readonly_identity();

create policy "majiu readonly vendors" on public.vendors for select to authenticated using ((select private.is_factory_readonly_user()));
create policy "majiu readonly products" on public.products for select to authenticated using ((select private.is_factory_readonly_user()));
create policy "majiu readonly prices" on public.vendor_prices for select to authenticated using ((select private.is_factory_readonly_user()));
create policy "majiu readonly shipments" on public.shipments for select to authenticated using ((select private.is_factory_readonly_user()));
create policy "majiu readonly shipment photos" on public.shipment_photos for select to authenticated using ((select private.is_factory_readonly_user()));
create policy "majiu readonly photo objects" on storage.objects for select to authenticated
using (bucket_id='factory-photos' and (select private.is_factory_readonly_user()));
commit;
