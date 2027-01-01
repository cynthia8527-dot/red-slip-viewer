# 已中止的測試庫 SQL 請求：勿執行或重送

目標：factory-board-test / zfcsuxihpakrsohvcwlr。不是正式 factory-board。工具 execute_sql；確認卡 Sentinel_b8177c74d5dc8191a00cb1763d0d4397 / lucky-pond-85931126。工具回 aborted by user，沒有取得驗證通過結果。

目的本來是用交易內模擬 Auth 身分，證明同一測試貨件的 UPDATE、照片關聯 DELETE、INSERT 及寫入 RPC 會被 RLS 拒絕，再撤銷讀取並 ROLLBACK。**這不是純 SELECT**：原請求包含 INSERT auth.users、INSERT 私有授權、INSERT profile 的拒絕探測、UPDATE 貨件、DELETE 照片關聯、INSERT 貨件／Storage 的拒絕探測、UPDATE 私有授權，因此平台偵測到破壞性 SQL 的確認卡合理。沒有 DROP 或 TRUNCATE。不能因預期 RLS 拒絕或最後 ROLLBACK 就把它當只讀、把確認視為可繞過。

原完整 SQL 如下，僅作事件記錄：

```sql
begin;
insert into auth.users(id,email) values('e6120800-0000-4000-8000-000000000001','majiu-readonly-permission-probe@example.invalid');
insert into private.factory_readonly_access(user_id,enabled,approval_reference) values('e6120800-0000-4000-8000-000000000001',true,'test-only-rollback-permission-probe');
do $$ declare denied boolean=false; begin
 begin insert into public.profiles(user_id,email,role,active) values('e6120800-0000-4000-8000-000000000001','majiu-readonly-permission-probe@example.invalid','staff',true); exception when check_violation then denied=true; end;
 if not denied then raise exception 'Reader acquired employee profile'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','e6120800-0000-4000-8000-000000000001',true);
do $$ declare n int; denied boolean; begin
 if not private.is_factory_readonly_user() or private.is_active_factory_user() or private.is_factory_admin() then raise exception 'Unexpected reader permissions'; end if;
 if (select count(*) from public.shipments where id='f620e2cc-2991-4d54-a32e-00aed66c547a')<>1 then raise exception 'Reader cannot select fixture shipment'; end if;
 if (select count(*) from public.shipment_photos where shipment_id='f620e2cc-2991-4d54-a32e-00aed66c547a')<>1 then raise exception 'Reader cannot select fixture photo'; end if;
 if (select count(*) from storage.objects where bucket_id='factory-photos-test' and name like 'shipments/f620e2cc-2991-4d54-a32e-00aed66c547a/%')<>1 then raise exception 'Reader cannot select private object'; end if;
 update public.shipments set note=note where id='f620e2cc-2991-4d54-a32e-00aed66c547a';
 get diagnostics n=row_count; if n<>0 then raise exception 'Reader updated shipment'; end if;
 delete from public.shipment_photos where shipment_id='f620e2cc-2991-4d54-a32e-00aed66c547a';
 get diagnostics n=row_count; if n<>0 then raise exception 'Reader deleted photo'; end if;
 denied=false; begin insert into public.shipments(vendor_name,item_name) values('FORBIDDEN','FORBIDDEN'); exception when insufficient_privilege then denied=true; end;
 if not denied then raise exception 'Reader inserted shipment'; end if;
 denied=false; begin insert into storage.objects(bucket_id,name) values('factory-photos-test','shipments/FORBIDDEN.png'); exception when insufficient_privilege then denied=true; end;
 if not denied then raise exception 'Reader uploaded object'; end if;
 denied=false; begin perform public.import_vendor_workbook('[]'::jsonb); exception when insufficient_privilege then denied=true; end;
 if not denied then raise exception 'Reader called write RPC'; end if;
end $$;
reset role;
update private.factory_readonly_access set enabled=false where user_id='e6120800-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
 if private.is_factory_readonly_user() or exists(select 1 from public.shipments where id='f620e2cc-2991-4d54-a32e-00aed66c547a') or exists(select 1 from storage.objects where bucket_id='factory-photos-test') then raise exception 'Revocation failed'; end if;
end $$;
rollback;
select json_build_object('permission_probe_passed',true,'auth_identity_was_transactional_simulation',true,'new_persistent_auth_users',(select count(*) from auth.users where id='e6120800-0000-4000-8000-000000000001'),'enabled_readers',(select count(*) from private.factory_readonly_access where enabled),'fixture_note_restored',(select note='Synthetic test-only direct entry acceptance' from public.shipments where id='f620e2cc-2991-4d54-a32e-00aed66c547a'));
```

中止後只送純 SELECT 查回：臨時 Auth 使用者 0、唯讀授權列 0、enabled=0，原貨件 1、照片關聯 1、原備註正確。未重送此動作。這些是當前狀態證據，不是原權限驗證成功證據。正式仍無本案權限表／政策／新帳號，也未讀寫正式業務。
