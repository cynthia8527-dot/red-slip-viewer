# Original-computer live TEST acceptance

These helpers preserve the distinction between offline simulation, live TEST acceptance, and production activation. They are manual acceptance tools, excluded from normal CI execution. The completed evidence is in ../evidence/write-acceptance-live-20261209.json.

## What was actually exercised

Business mutations used the existing fixed PowerShell entry, not management SQL. The helper serves unchanged vendors/index.html, calculator/index.html and board/index.html on an ephemeral 127.0.0.1 port with TEST config. A separate headless Edge test context uses the existing protected TEST session in memory. SDK, Auth, REST, Edge functions and private Storage are real; no business responses or images are mocked. This does not control the user's open Chrome or claim a deployed test URL was used. Production hosts are blocked and counted.

The original Windows user's protected credential stays at the existing local reference; helpers do not print or copy it. Do not transfer it to a cloud computer. Do not install dependencies through the shared node_modules junction. Playwright is resolved from the existing original checkout.

## Fixed entry for the coordinating conversation

Working directory on DESKTOP-TA98K94: the existing red-slip-viewer-agent-test-20261208 candidate checkout under the original project. On this computer, run saved operation JSON through:

~~~powershell
pwsh -NoProfile -File .\agent\invoke-test.ps1 -OperationFile 'absolute path of a saved operation JSON'
~~~

The entry verifies its source manifest and permits only the fixed TEST project. Operations and supported fields are in ../README.md. Use read before updates, retain exact updated_at/request_id, inspect readback before retrying uncertain results, and replay the identical saved operation. The original coordinating conversation already confirmed nonce majiu-main-1796703780733-557655 on 12/8; this live extension uses the same entry. No skill reinstall or alternate credential channel is needed.

## Resume completed acceptance, without a new intake

~~~powershell
node agent/acceptance/verify-writes-test.mjs
node agent/acceptance/verify-product-page-test.mjs
~~~

verify-writes-test keeps immutable operations and a phase receipt under tests/tmp/factory-writes-20261209. A completed run performs readback checks and does not repeat mutations. After interruption, inspect that receipt and the destination first. Never delete the receipt to force a new run. The exact retained vendor/product/shipment IDs are hardcoded; no arbitrary project URL is accepted. If the initial expected fixture differs, stop.

The write sequence changes and restores the vendor note, replaces a synthetic price while preserving history, then changes/restores the same shipment. It intentionally retains the new synthetic price/history. The read-only product-page helper verifies the existing linked image without uploading again. The previously run ../probe-product-photo-test.mjs has its own immutable request and receipt; do not rerun it to manufacture additional evidence.

## Remaining production work

The production readonly table/policies were separately approved and applied, with enrollment still disabled. Dedicated Auth creation and actual dedicated-account readback remain pending. Production writes need a separately revocable server-enforced action allowlist, compatible RLS/RPC/Edge gates and atomic expected_updated_at checks. Existing test admin access, a local activation flag or staff role cannot substitute for these controls. No production migration or website/Edge deployment is authorized by these acceptance commands. Exact planned scopes and rollback are in ../WRITE_ACCEPTANCE.md and ../PRODUCTION_RUNBOOK.md.
