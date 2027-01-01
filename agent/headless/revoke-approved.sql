-- NOT EXECUTED. Replace NULL with the independently verified dedicated UUID.
-- No business rows, old prices, original images, employees or audit rows are deleted.
begin;
set local lock_timeout='5s';
do $revoke$
declare expected_user uuid := NULL;
begin
 if expected_user is null then raise exception 'Verified dedicated UUID required'; end if;
 if not exists(select 1 from auth.users where id=expected_user and lower(email)='cynthia8527+majiu-factory@gmail.com') then
  raise exception 'Exact dedicated identity required';
 end if;
 update private.factory_agent_access set enabled=false
 where user_id=expected_user and approval_reference='Sentinel_41dea3d0750481918f7b0947e60dbea0';
 if not found then raise exception 'Expected approved enrollment not found'; end if;
end;
$revoke$;
commit;
-- Separately revoke only this OAuth grant/platform connection and normal Auth sessions.
-- Keep the path guards, request/photo audit and any cleanup-pending entries.
