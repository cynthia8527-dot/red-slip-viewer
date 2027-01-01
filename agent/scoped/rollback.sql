-- Template only, not executed. Exact approved dedicated UUID is mandatory.
-- Pass the UUID as a psql variable; no wildcard/default account or business DML.
begin;
set local lock_timeout='5s';
update private.factory_agent_access set enabled=false where user_id=:'dedicated_user_id'::uuid;
commit;
-- Then disable that local activation and revoke only that Auth user's sessions.
-- Keep schema/audit rows and recover owned staged objects; no bulk business rollback.
