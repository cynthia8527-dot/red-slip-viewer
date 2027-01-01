# Actual dedicated TEST data path — 2026-12-14

[Receipt](../../evidence/readiness-hosted-actions-20261214.json) and [real platform CI](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/49186284198) are separate evidence. The hosted receipt is not a mock or a replay of the earlier one-note trial.

## Actual original-PC entry

The existing normal nonemployee TEST account used agent/invoke-test.ps1 -DedicatedScoped with its original DPAPI reference in place, ten immutable exact requests, and no new password prompt. Target was only zfcsuxihpakrsohvcwlr. All company operations ran in the background under the original ordinary Windows user.

The actual entry created two prefixed fake vendors, edited the first vendor note, created one fake product with initial 70/kg price, replaced that price with 71/kg, added an independent 80/kg price for the second vendor, created one intake/shipment, marked it shipped, and uploaded a product photo and shipment photo. Ten committed mutation receipts were added to the original two; both photo retries returned replayed=true without extra rows/objects.

Dedicated reads returned old price 70/kg effective 2026-12-07 through 2026-12-13, new 71/kg effective 2026-12-14 with no end date, and shipped amount 213 for weight 3. Both actual private downloads were 22,480-byte 640x480 PNGs with SHA256 76bbb937891e3fa08b97d1c75d963b9c50ee28a70a428694c0ad252b49ce0723.

## Employee-page readback

Headless Edge on the original PC loaded unchanged main vendors/calculator/board page source against the real hosted TEST database and private Storage. Only the isolated TEST config and pinned SDK transport were supplied locally; there were zero API response mocks and zero UI business writes. A separate existing normal TEST employee/admin Auth identity was used solely as a read-only browser verifier, never as the business writer, then logged out.

The original calculator DOM was checked row by row for both amount/unit and exact date range. The vendor note, product photo, shipped amount/note, and shipment photo were visible; both images decoded with naturalWidth=640. Screenshots contain only selected synthetic TEST content:

- [Vendor note](../../evidence/readiness-hosted-vendor-20261214.png)
- [Product and current price](../../evidence/readiness-hosted-price-product-20261214.png)
- [Shipment photo](../../evidence/readiness-hosted-shipment-photo-20261214.png)

The page sources match main df76042b after normalizing Windows line endings. The separate older employee checkout is 503a0ada and differs; it was untouched. The public hosted frontend URL/deployed asset version was not independently opened. Do not call this a verification of every deployed frontend or of that older checkout.

## Server restriction and final state

The run accepted only exact saved request JSON on newly created, dispatcher-owned synthetic IDs, with an expiring lease and one scope temporarily applied inside each transaction. No permanent broad read/write scopes were granted. PGlite security checks and real disposable Auth/PostgREST/Storage/browser CI passed before the hosted run, including failed-operation rollback and unrelated-row denial.

At completion both exact-user enable flags are false, resting scopes remain vendor.update, transaction contexts are empty, dedicated employee profiles are zero, and the old note trial remains restored with its original note. The original employee profile fingerprint remains 421c11b91a3c02f66a4b20fc55e3bc1f. Replaying the already committed vendor-create request under the same normal dedicated Auth identity reached the server and returned HTTP 403 / SQLSTATE 42501, "Exact TEST action trial is disabled or expired", followed by logout. New fake rows/photos and immutable audit remain for review; no deletion/reset was used.

## Migration-card status

The parent later instructed that the possible destructive migration card must not be retried. A read-only check confirmed this TEST migration had already executed before that stop arrived: version 20261214004136, restrict_dedicated_test_actions_to_exact_saved_requests. Stored SQL SHA256 exactly matches action-trial.sql: 50e49eaa16332503e3fff3c79be0a0f27909141d1d76738b395acbddc33d7ccf. It was not retried after the stop.

That exact file has no DROP or TRUNCATE statement. DELETE tokens in audit triggers reject removal; its sole DELETE statement (line 103) clears only the current backend/transaction/dedicated-user row from private.factory_action_trial_context. The two UPDATE statements (lines 92/102) set and restore that exact dedicated user's transient scope inside a guarded transaction, both with WHERE user_id=uid. It contains no business-data deletion/reset, unqualified update, or employee policy modification. Do not dismiss the card as unapplied, reinstall the migration, or attempt schema cleanup without checking the destination and a new specific instruction. Both TEST enable flags are already off.

Security advisor private-table no-policy findings reflect intentionally inaccessible controls; authenticated SECURITY DEFINER RPC findings require maintaining the explicit normal Auth, owner/grant/manifest checks and empty search_path. See [private RLS](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), [dispatcher review](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable). The existing [leaked-password protection setting](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) was not changed.

## Remaining boundary

Production received zero requests, migrations, data writes or deployments this round; production writing is not enabled. PR #10 remains draft. Reboot persistence remains awaiting a normal boot after the original save; fresh-process login and service restart tests do not establish that boundary. Formal production enrollment/activation remains the precise decision described in NEXT_STEPS.md; no sample write to real accounts is required or authorized by this TEST receipt.
