# Hosted TEST readiness handoff

Latest original-PC check (2026-12-14): sources synced to 8cc4551 under the original ordinary Windows user. Existing protected TEST login succeeded and logged out in a fresh background process, with zero prompts/business/grant changes and unchanged private DACL. OS boot is 2026-11-05, before the 2026-12-09 save, so the guarded restart receipt is awaiting_normal_restart; actual OS reboot persistence remains unverified. See [actual receipt](../../evidence/readiness-saved-login-20261214.json). Older status paragraphs below are historical.

Latest supplement (2026-12-11): real disposable minimum-scope operations, unchanged employee-page readback and Auth-container restart passed; Windows synthetic main-login save passed. Hosted permissions remain unchanged/disabled and the company PC is offline. See [NEXT_STEPS.md](NEXT_STEPS.md) and [actual evidence](../../evidence/readiness-operations-20261211.json). This does not claim original Windows reboot acceptance or production activation.

The one approved hosted TEST note trial is complete on the original company PC. [Actual evidence](../../evidence/readiness-hosted-note-trial-20261209.json), [exact results and safeguards](NOTE_TRIAL.md), and [one-time login reuse](LOCAL_LOGIN.md) are the current source of truth. Earlier preparation receipts remain historical evidence. Do not recreate the account, ask for the password again or repeat accepted intake/photo cases.

| Target | Verified state | Remaining work |
|---|---|---|
| Original company PC DESKTOP-TA98K94 | Real saved dedicated TEST login reused by two new processes and actual fixed business entry; ordinary Windows token; protected DACL unchanged | No human step remains for this completed trial. Reboot persistence can be checked after a normal restart; no restart was performed |
| Hosted TEST zfcsuxihpakrsohvcwlr | Base migration 20261209014405 and one-note guard 20261209014410 installed; one normal nonemployee dedicated user; note restored; access disabled; phase restored; server returns 403/42501 after revocation | Broader dedicated TEST operations need separately approved exact scopes and a reviewed transition from the exhausted one-note guard. Do not silently reset/remove it |
| Main icqdmzndjmxffnlciijs | No change this round. Last recorded shipments v9 / product-photos v7 and main Git df76042b79a0298950c64a1f39d88bf262b821a0; scoped writer not activated | Exact production revision, actual dedicated UUID, selected scopes and activation authorization are still required; recheck current fingerprints/names before proposing application |

## Prepared implementation and production boundary

The existing Auth/PostgREST backend and fixed original-PC caller are reused. Employees keep the existing pages. Candidate SQL is agent/scoped/access.sql, SHA256 5e6848e1584ced29e9e5af0db674a28b123d708a7880371e08df385b123766ac; [writer README](../README.md) lists scopes, transaction behavior, preflight, disabled production invocation and rollback. Production preflight must check exact project/private bucket, old role/policy/helper fingerprints and absence of new same-name objects. Unexpected names require review, not DROP/replace. No employee or public/anonymous rights are requested.

The TEST compiler changes only the four bucket literals to factory-photos-test and adds mandatory TEST/private 10MiB bucket checks. access.test.sql SHA256 is 583813258b40b2a3ca713370b6777ff76cbdcedcb2f243d6923d5527995258dc. Do not apply it to main or reapply installed TEST migrations. TEST's existing Edge remains shipments v10 / product-photos v4; no Edge or employee website deployment is part of this work.

The smallest next production decision must name: the exact reviewed access.sql revision; one verified normal nonemployee production Auth UUID; only the selected read/vendor/product/price/shipment/photo scopes; and permission to enable that one access row plus actor-bound local activation. Provisioning uses official Auth workflow, never SQL into auth.users, employee promotion or service/admin key as daily identity. An instruction to change real business records remains a separate operation. No real record should be used as an activation test.

A platform login/confirmation, if actually required for official Auth provisioning, is the only human operation to request after all independent preparation. Do not reuse a stale login card or ask the owner to find existing project data. The TEST saved login does not activate or authenticate production.

## Rollback

The tested rollback is exact-user enabled=false, normal logout and closed local activation. It already holds for the completed TEST trial. Preserve the two write receipts, restored limit, photo-stage audit and retired-path guards; no employee role or business deletion. Committed business data before revocation must be reviewed explicitly. Storage compensation must resolve identical commit replay first, then retire only an owned unlinked stage before removing that object; cleanup_pending is not successful rollback.

## Existing evidence retained

- Full baseline 8439389166a2a8885f1be5685683e41e4611184d: [174/0/0 offline](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/48212794194), [fresh/recovery/volume/upgrade](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/48212794204).
- Source 28b93d2: [10/0/0 focused readiness cases](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/48218868206), [disposable real-platform image readiness passed](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/48218868150). Baseline suites were reused, not rerun.
- [Image evidence](../../evidence/readiness-image-formats-20261209.json): JPEG and WebP for product/shipment, 640x480 decode/private download/replay, valid 10,485,759 and 10,485,760-byte images accepted, 10,485,761 rejected by client and actual Storage without residual association/object. Isolated platform cleaned up.
- Earlier hosted TEST intake, shipment/product photo and price-history acceptance is retained; it was not repeated for this note trial. Atomic failure/old-price retention and broader revoke tests remain isolated-platform evidence, separate from actual hosted dedicated note acceptance.

No main SQL, production login, business write, merge, public entry or employee page change occurred. PR #10 remains draft.
