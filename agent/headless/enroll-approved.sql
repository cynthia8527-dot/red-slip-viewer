-- NOT EXECUTED. Only after official Auth creation, exact UUID readback,
-- normal platform approval and original-policy/profile/ACL preflight comparison.
-- Replace NULL with the independently verified UUID for the exact approved email.
-- The unedited template fails closed. No Auth/profile/allowlist or business DML.
begin;
set local lock_timeout='5s';
do $enroll$
declare
  expected_user uuid := NULL;
  expected_email constant text := 'cynthia8527+majiu-factory@gmail.com';
  approval constant text := 'Sentinel_41dea3d0750481918f7b0947e60dbea0';
begin
  if expected_user is null then raise exception 'Verified dedicated UUID required'; end if;
  if (select count(*) from auth.users where id=expected_user and lower(email)=expected_email and email_confirmed_at is not null) <> 1
    or (select count(*) from auth.users where lower(email)=expected_email) <> 1 then
    raise exception 'Exact confirmed dedicated Auth identity required';
  end if;
  if exists(select 1 from public.profiles where user_id=expected_user)
    or exists(select 1 from public.allowed_emails where lower(email)=expected_email) then
    raise exception 'Dedicated identity must not be an employee';
  end if;
  if exists(select 1 from private.factory_agent_access where user_id=expected_user) then
    raise exception 'Existing enrollment must be inspected, never overwritten';
  end if;
  insert into private.factory_agent_access(user_id,enabled,scopes,approval_reference)
  values(expected_user,true,array[
    'read','photo.read','vendor.create','vendor.update','product.create','product.update',
    'price.create','price.replace','shipment.create','shipment.update',
    'photo.product.upload','photo.shipment.upload'
  ]::text[],approval);
end;
$enroll$;
commit;
-- Initial acceptance is READ ONLY through the actual dedicated OAuth connection.
-- Inspect factory_profile, then a requested existing record and associated original image.
-- This enrollment is not approval for a fake production business mutation.
