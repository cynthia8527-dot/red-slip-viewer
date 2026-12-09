# Hosted TEST readiness handoff

Latest status (2026-12-09): the owner approved one hosted TEST trial. The exact base SQL and an additional one-vendor/note/two-write restriction are now installed, with zero enrolled identities. See NOTE_TRIAL.md and ../../evidence/readiness-note-trial-20261209.json. Older inspection and broad-scope instructions below are historical preparation; the narrow trial procedure supersedes them. Main remains untouched.

| Target | Observed | Remaining work |
|---|---|---|
| Original company PC DESKTOP-TA98K94 | Candidate d22ec38, real PowerShell disabled guard previously passed; no usable local Docker/Supabase/WSL runtime found | Sync final draft. Real dedicated login/write/revoke requires the hosted TEST prerequisites below. Do not substitute the existing TEST admin or install system virtualization for this test. |
| Hosted factory-board-test zfcsuxihpakrsohvcwlr | shipments v10, product-photos v4, both JWT-verified; last migration prepare_dedicated_readonly_access 20261208044025; 2 employee profiles; 0 nonemployee Auth users; new scoped schema/RPC absent; private factory-photos-test capped at 10,485,760 bytes | Review/approve TEST-only schema and provision a new normal dedicated TEST Auth identity without a profile; save its login protected on the original PC; enable only that UUID/scopes, then run the original fixed entry and revoke it. |
| Main factory-board icqdmzndjmxffnlciijs | shipments v9, product-photos v7; last migration add_dedicated_factory_readonly_access 20261208051310; 1 employee profile; 0 nonemployee Auth users; new scoped schema/RPC absent; private factory-photos capped at 10,485,760 bytes | A separately approved exact production schema revision, dedicated identity, selected scopes and local activation are still required. Do not deploy or enable main as part of TEST readiness. |

## Exact TEST change prepared

access.test.sql is generated from the reviewed single source ../access.sql (SHA256 5e6848e1584ced29e9e5af0db674a28b123d708a7880371e08df385b123766ac). It changes exactly the four bucket literals to factory-photos-test and prepends mandatory checks for the existing TEST project identity and exact private 10MiB bucket. Its own SHA256 is 583813258b40b2a3ca713370b6777ff76cbdcedcb2f243d6923d5527995258dc. All DDL is one transaction. It creates empty scoped authorization/audit/stage tables, authenticated-only RPCs, scoped read/Storage policies and dedicated/path guards; no enrollment, employee-role mutation or business-row write is included. Same-name objects must be absent; unexpected names are a stop, not a drop/replace.

Do not install the canonical main-bucket SQL directly in hosted TEST. Regenerate with node agent/scoped/hosted-test/prepare.mjs and verify manifest.json; source drift is rejected. New focused CI applies this exact prepared TEST SQL only to a freshly created disposable platform, not to hosted TEST.

The two delegated internal functions are already present and have the same metadata fingerprints in both existing projects:

- create_shipment_idempotent(jsonb,text,date,uuid,text): 81cf288e40fe0de9ba0c726d59963680.
- update_shipment_with_group(uuid,jsonb,uuid,text,date): 9e3b790af555d9ed4266f9dd988d3d88.

The TEST initial-product RPC has a different fingerprint and its old photo-cleanup RPC is absent. The new scoped implementation does not call either; do not replace those functions, deploy Edge, or apply a full main rebuild to align them. Existing TEST employee policies and profiles must compare unchanged before/after the additive migration.

## Smallest approval and original-PC procedure still needed

1. Approve only the exact prepared TEST schema above, plus creation of one dedicated normal TEST Auth account without an employee profile. Proposed synthetic email: codex-majiu-scoped-20261209@example.invalid. It does not currently exist as a nonemployee identity. Use the authorized Auth management UI/API, not SQL inserts into auth.users, not a profile promotion, and not a service/admin key as the daily login. The connector does not expose Auth user creation. Whether an existing dashboard session works or a platform login step is required is not established by this read-only inspection.
2. After normal account creation, obtain its actual UUID from Auth and verify confirmed identity/no profile. Only then prepare the exact enrollment row with the approved scope subset/reference. Insert it disabled first; after approval enable only that UUID. Do not copy/delete either existing TEST employee profile to make a dedicated account.
3. On the original Windows user, use save-login.ps1 with the TEST public project key from existing public project configuration. Password entry stays in local SecureString/DPAPI, not chat/tool text. The script is prepared only and has not been run; no old credential file is read or copied.
4. Run a read plus one controlled note change on the retained synthetic vendor through the existing fixed caller: pwsh -NoProfile -File .\agent\invoke-test.ps1 -DedicatedScoped -CredentialFile 'original protected dedicated TEST reference' -OperationFile 'saved operation.json'. Read exact updated_at first. Use the retained synthetic UUIDs, restore the note and preserve request IDs. Do not recreate the previously accepted intake or shipment photo.
5. Revoke only the dedicated TEST access row, verify a second saved mutation under the same dedicated identity is denied with unchanged destination data. The fixed invoker signs out after each call; do not describe that probe as same-JWT testing. Same-JWT revocation was separately verified in the disposable-platform receipt. Existing main/TEST business rows are not permission probes. For the controlled synthetic vendor probe, the original note must be restored before final revocation. Preserve the receipt and logout normally.

Until steps 1–3 are authorized/completed, the company-PC dedicated login/write/revoke is blocked before login. The prior disabled-invoker test and a disposable CI identity must not be relabelled as that acceptance.

## Rollback

Disable only private.factory_agent_access.enabled for the exact approved TEST UUID using ../rollback.sql, with an additional check that the connection still has the existing TEST project marker/bucket. Revoke only that Auth identity's sessions and disable its local activation. Preserve request/stage audit and retired-path guards; recover any owned unlinked pending image first. Do not change employee roles or old policies, delete business rows, drop the shared private schema, or bulk revert production data. An installed-but-empty candidate is disabled by default and can remain in place pending review; uninstalling it is not necessary for operational rollback.

## Focused test scope

This round runs only new JPEG/WebP and file-size boundary cases plus TEST compiler/source-scope checks. The automatic selector compares all changed paths to the previously fully verified d22ec38 baseline. Any business source, original test or unknown path change routes back to the old complete suites. It never reports the prior 174 tests as newly executed. No CI credential is used as a company-PC identity.

## Completed independent supplement

Source 3c029e7 focused CI 48203742739 passed. JPEG (15,505 bytes) and WebP (8,532 bytes), each for product and shipment, passed upload/replay/private download/640x480 browser decode. Valid padded PNGs of 10,485,759 and 10,485,760 bytes passed; 10,485,761 bytes was rejected before client RPC/Storage and separately rejected by real Storage (HTTP 400 size error), with no object/link and the server probe stage retired. Final disposable rows/accounts/sessions/objects were zero. The prepared TEST SQL hash 583813258b40b2a3ca713370b6777ff76cbdcedcb2f243d6923d5527995258dc was exercised in that disposable platform.

Source checks were four new cases, all passed. The prior 174-case/full-rebuild acceptance was not rerun. Evidence: ../../evidence/readiness-image-formats-20261209.json. This does not authorize applying TEST permissions or claim company-PC dedicated login acceptance.
