# One approved hosted TEST note trial: completed

On 2026-12-09 the original company PC's actual dedicated entry completed real login, read, one synthetic vendor-note change, readback, restoration, restored readback, revocation and denial. [Sanitized actual evidence](../../evidence/readiness-hosted-note-trial-20261209.json) supersedes earlier preparation-only status. No further password input or account creation is needed.

Only TEST zfcsuxihpakrsohvcwlr was used. The normal dedicated Auth user is 955fcdd0-40e6-4d9a-b4f6-ac5d11e9ade0, with no employee profile. Its address remains private; the approved alias digest is ba2a6b492151c349541768080159dc029dba4b5191cd390b003ccabe4f89ce72. The original Windows user's protected reference was saved once, followed by two real new-process login/logout successes. See [LOCAL_LOGIN.md](LOCAL_LOGIN.md).

## Exact installed restriction

- Base access.test.sql SHA256 583813258b40b2a3ca713370b6777ff76cbdcedcb2f243d6923d5527995258dc, installed migration 20261209014405.
- Additive note-trial.sql SHA256 fed6f911aa1091ee66ca441d4a12f91ce7192c0072a75793c51e46a6b3ae8eeb, installed migration 20261209014410. Neither migration was repeated this round.
- Approval Sentinel_486e0f7f1ca481918bdb26aa944aa758 permitted one retained synthetic vendor note, not broad vendor writes. A private immutable limit was inserted first, binding this UUID, vendor d31a0dc7-d0f5-47de-97ed-5960b65702d4, original note and exact trial marker. Access was inserted disabled, then briefly enabled with exactly vendor.update. No read scope was granted; the separate RLS policy exposed only this bound vendor.
- Database guards restrict the target, fields, values and phase: original to exact trial marker to original, maximum two physical writes. Phase, business write and request ledger share the same transaction. Wrong row/field/value, broader grant and later transaction failure were verified previously in isolated PGlite, not probed against other hosted records.

## Actual results through the original fixed entry

Source 28b93d2f3f986870ffa6927a74afffb7b95e5079. Caller: agent/invoke-test.ps1 -DedicatedScoped with original protected credential reference and immutable operation JSON. Each business call used the dedicated normal identity and logged out; no manager/service identity was substituted.

| Step | Actual result |
|---|---|
| Read | Synthetic test-only direct entry acceptance; updated_at 2026-12-09T00:09:59.039+00:00 |
| Change and readback | AGENTNOTE_e2daea15-d7aa-42a7-9c97-dbc3d0e0bbe4; request c4678e8f-5335-4a1c-b7fc-4cbc6b144c90; updated_at 2026-12-09T04:03:29.876323+00:00 |
| Restore and readback | Original note restored; request 7555b779-83fa-4725-bcda-3ed123d37cd7; updated_at 2026-12-09T04:04:04.795641+00:00 |
| Revoke | Exact dedicated access row enabled=false; limit phase=restored |
| New request through fixed entry | Refused: Dedicated scoped entry is disabled on server. No ledger entry for blocked request 8fcb34fb-40c6-46a3-9163-1beea56818b7 |
| Server proof using same dedicated identity | Direct replay of the already committed original request returned HTTP 403 / SQLSTATE 42501, Dedicated action not granted; logout confirmed. This proves actual server enforcement independently of the client check, without sending a fresh business write |

Final ledger has exactly the two approved write/restoration receipts; note remains original. Employee profile fingerprint is unchanged at 421c11b91a3c02f66a4b20fc55e3bc1f. Original public/storage policy fingerprint is unchanged at f685ba9e5d2a35839774e7fd226b0752 (excluding only candidate policies). The private directory DACL also remained unchanged. Nonsecret raw local audit is retained in tests/tmp/hosted-note-trial-e2daea15-d7aa-42a7-9c97-dbc3d0e0bbe4; no credential content is published.

## Current safe state and limits

The dedicated account is retained but its business access is disabled. The limit is restored and must not be reset or removed to repeat the trial. Retain ledger/limits and additive guards. Do not bulk delete, change employee roles or restore databases. The approved note restoration and exact access disable are already complete.

This round did not open the employee browser UI to inspect the temporary note: proof is through the actual dedicated caller and stored-record readback. Earlier original-page photo/intake acceptance remains separate and was not repeated. Reboot persistence, broader hosted TEST dedicated scopes and production dedicated login/write activation remain unverified here.

PR #10 remains draft, no merge/deployment. Main icqdmzndjmxffnlciijs, its Auth, business data and employee pages were untouched. Broader vendor/price/shipment/photo activation requires a separately reviewed exact identity, scope set and rollout authorization; this completed two-write trial cannot be widened implicitly.
