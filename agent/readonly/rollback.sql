-- First disable the precise dedicated user in private.factory_readonly_access.
-- Do not delete an Auth user while tokens may still exist. Revoke its sessions.
-- Optional full removal, only after checking these exact objects remain ours.
begin;
drop policy "majiu readonly photo objects" on storage.objects;
drop policy "majiu readonly shipment photos" on public.shipment_photos;
drop policy "majiu readonly shipments" on public.shipments;
drop policy "majiu readonly prices" on public.vendor_prices;
drop policy "majiu readonly products" on public.products;
drop policy "majiu readonly vendors" on public.vendors;
drop trigger factory_readonly_profile_guard on public.profiles;
drop trigger factory_readonly_access_guard on private.factory_readonly_access;
drop function private.guard_factory_readonly_identity();
drop function private.is_factory_readonly_user();
drop table private.factory_readonly_access;
commit;
