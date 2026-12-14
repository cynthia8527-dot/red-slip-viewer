# Dedicated writer candidate (not enabled in production)

This extends the same Auth and PostgREST backend. No employee role, role helper, old policy, Edge function or employee HTML changes. All business mutation paths use one authenticated transaction RPC; authenticated/anon receive no new direct business-table writes. No account, grants, secrets or production activation are embedded.

`private.factory_agent_access` holds one independently disabled account and explicit action scopes. Enrollment is incompatible with any employee profile (including inactive profiles), in both directions. Each RPC locks that account's grant before scope checks, CAS, ledger lookup and mutations. Revocation serializes with in-flight transactions: after a revocation transaction commits, a new mutation or old successful replay fails. It does not retroactively cancel an operation already committed. The CLI's mode/activation is an additional guard, never the source of authority.

Supported scopes: read, photo.read, vendor.create/update, product.create/update, price.create/replace, shipment.create/update, photo.product.upload, photo.shipment.upload. No account administration, import, SQL, permanent deletion, arbitrary Storage path, staff role, backup or LINE scope. Scope membership authorizes the action across factory records; this is not per-vendor row partitioning.

The candidate SQL has an empty search_path and typed allowlists. Vendor/product updates and price replacement lock the target and compare expected_updated_at in the same transaction. A private user/request ledger returns the same saved result, rejects changed operations and rolls back with the business write. New product+price and shipment+group use the same transaction. Old prices remain rows with bounded periods. Shipments reuse the existing internal atomic RPCs; new shipping snapshots use a single effective vendor UUID/product UUID price and exact numeric whole-currency rounding. The candidate rejects ambiguous prices and unsupported units rather than rewriting legacy pricing.

Price-related calls briefly take a transaction lock on vendor_prices so original employee price writers cannot change the terms between validation and snapshot/period mutation. Lock timeout is 5 seconds. This may delay or fail a competing action; it cannot leave partial rows. It does not change employee permissions. Native legacy APIs retain their existing behavior outside this new transaction path.

## Photos and failure handling

The same entry reserves an immutable path, uploads without upsert, then atomically commits the association and replay ledger. Product association compares the previous path while locked. Shipment association locks/rechecks a non-demo, non-voided shipment. Read policies cover associated private files and owned ready stages, not unrelated buckets. Replacing a product photo retains its previous object; this candidate grants no deletion of historical linked photos.

Storage bytes and PostgreSQL cannot share one transaction. A failed/uncertain link first replays the identical commit to resolve a lost response. Only if it still cannot confirm success does the entry retire its own unlinked stage before deleting that object. A revoked account retains only that narrow compensating-cleanup ability. Linked files and other users' files cannot be retired or deleted. Two additive triggers apply only to reserved scoped paths and also prevent existing employee APIs from later relinking a retired stage. Ordinary legacy paths are unaffected. Retain these guards and tombstones during rollback. A failed cleanup is explicitly reported as cleanup_pending with the saved request/path; never report it as a completed rollback. Retain the immutable operation and inspect the destination before any retry. A retired photo request cannot be reused.

## Same fixed caller, isolated test mode

On the original Windows computer, after a dedicated TEST identity is provisioned and its normal password is protected locally:

```powershell
pwsh -NoProfile -File .\agent\invoke-test.ps1 -DedicatedScoped -CredentialFile 'original protected dedicated TEST credential reference' -OperationFile 'saved operation JSON path'
```

The switch requires an explicit credential reference, uses only factory-board-test, verifies the source manifest and rejects employee profiles. It does not create/provision an account, promote the existing TEST admin, transfer credentials or enable main. Existing non-scoped TEST acceptance commands remain available for their existing receipts. Production createMainEntry refuses mutations unless identity_mode is dedicated-scoped; activation remains disabled and requires the approved exact user UUID and action list.

## Required evidence

`tests/factory-scoped.test.mjs` is real in-process PostgreSQL with Auth/Storage schema doubles. It verifies RLS and private-table denial, no profile enrollment, CAS, rollback after old-price close, group rollback, both photo associations and revoked-stage cleanup. It is not live Auth/Storage proof.

`tests/rebuild/scoped-platform.mjs` runs inside the existing full-platform disposable Supabase CI only. It provisions a synthetic dedicated Auth account without an employee profile, logs in normally, uses the same scoped executor as the fixed entry for real RPC/Storage requests, races two edits, injects transaction failures, uploads/replays/downloads a valid 640x480 PNG for both kinds, revokes after upload before commit, and verifies no unlinked object/extra association remains. Provisioning/cleanup use only this disposable platform's admin API; business calls use the dedicated account JWT. It does not prove that the hosted TEST or production dedicated account has been provisioned. No remote URL is accepted by the full-platform harness. Receipts are printed as SCOPED REAL PLATFORM PASS and saved under tests/tmp/scoped-platform.

## Minimal production authorization still needed

Before any application to main: recheck original object fingerprints, absence of the exact new names, existing role policies, Storage bucket, schema and target project. Complete dedicated-account real Auth validation and the exact candidate full-platform evidence first.

The owner would approve (1) this exact reviewed schema/function/policy revision in the original production project, (2) the exact dedicated Auth UUID, (3) the selected scopes from the list above and an approval reference, and (4) enabling that one access row and local actor-bound activation. No employee profile, service key as daily identity, Edge deployment, employee-site deployment, real business test mutation or public/anonymous RPC grant is included. A user instruction to change a real vendor/price/shipment/photo remains a separate business operation; activation itself does not request sample real changes.

Operational rollback: disable only the exact dedicated access row using rollback.sql; close/revoke that account's sessions and disable its local activation. Do not alter staff profiles. Keep the request/photo audit rows and cleanup pending stages before considering a later separately reviewed schema removal. Data already committed before revocation is retained and must be reviewed explicitly, not bulk reverted.

## Prepared production invocation (disabled; not run)

The writer has its own loader and guard. The existing readonly loader still rejects all mutations. If the same dedicated identity already has a protected readonly credential file, reference it in place; do not move/decrypt/export it or ask for its password again.

```powershell
pwsh -NoProfile -File .\agent\scoped\invoke.ps1 -OperationFile 'saved operation.json' -ActivationFile 'approved activation.local.json' -CredentialFile 'original protected dedicated credential reference'
```

activation.example.json is disabled, has no actor UUID or approval reference, and cannot send a login request. The manifest checks the reviewed client, transaction dispatcher, login loader and invoker. The run command archives immutable business operations before login. The test invoker and production invoker are separate hard bindings; there is no arbitrary target URL switch. The original Windows writer invocation is prepared and guard-tested, not yet exercised with a real dedicated hosted account.

preflight.sql contains only reads for same-name objects, original policies/profiles/helpers and the private bucket. Any unexpected existing new name requires review before applying access.sql. No original policy/helper fingerprint is silently accepted from the disposable fixture. After deploying the reviewed SQL, enrollment remains absent/disabled until the owner approves the actual Auth UUID, selected scopes and reference. That is the only account to enable; rollback.sql only disables that account.

The reviewed server source fe071335 has passed full real platform CI in fresh, upgrade, volume and recovery modes, including both legacy retired-path denials. The receipt copied from actual job logs is ../evidence/scoped-write-platform-20261209.json. The later preparation of the disabled production invoker does not imply a production login. All hosted TEST acceptance from the earlier receipt remains historical evidence and was not recreated.

Current candidate access.sql SHA256: `5e6848e1584ced29e9e5af0db674a28b123d708a7880371e08df385b123766ac`. The DDL file is transaction-wrapped; a same-name/schema/permission error rolls back the whole installation. No enrollment is in that file. Final head CI must pass before proposing this exact source for production.
