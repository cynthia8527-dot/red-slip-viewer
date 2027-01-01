# One-time local login: completed

Latest original-PC check (2026-12-14): sources synced to 8cc4551 under the original ordinary Windows user. Existing protected TEST login succeeded and logged out in a fresh background process, with zero prompts/business/grant changes and unchanged private DACL. OS boot is 2026-11-05, before the 2026-12-09 save, so the guarded restart receipt is awaiting_normal_restart; actual OS reboot persistence remains unverified. See [actual receipt](../../evidence/readiness-saved-login-20261214.json). Older status paragraphs below are historical.

Latest supplement (2026-12-11): real disposable minimum-scope operations, unchanged employee-page readback and Auth-container restart passed; Windows synthetic main-login save passed. Hosted permissions remain unchanged/disabled and the company PC is offline. See [NEXT_STEPS.md](NEXT_STEPS.md) and [actual evidence](../../evidence/readiness-operations-20261211.json). This does not claim original Windows reboot acceptance or production activation.

The owner completed one masked input on the original company PC and Windows user. The repaired, fixed launcher saved the dedicated TEST reference using original-user DPAPI. Real hosted Auth login and logout succeeded in two distinct new processes (36724 and 32088), with the exact verified nonemployee UUID. The password was not supplied in chat, displayed, copied from Chrome or transferred. No further human input is needed for the completed trial.

The private reference remains in tests/tmp/factory-scoped-test/credentials.dpapi.json on its original machine. Do not read/print its contents, overwrite it, move it or rerun signup/setup. Normal authorized entry code can reuse it in place. The private setup-receipt.json contains only identity, process IDs and booleans. The existing signup.pending.dpapi.json from the rejected invalid-domain attempt is not this password and must not be promoted.

[Actual hosted evidence](../../evidence/readiness-hosted-note-trial-20261209.json) records the two real Auth results plus the completed note trial. The actual fixed caller is agent/invoke-test.ps1 -DedicatedScoped with explicit private credential and immutable operation file references. It is hard-bound to zfcsuxihpakrsohvcwlr, validates source hashes, rejects employee identities and logs out after each call. Current server access is disabled, so the saved login does not confer business access.

## Protection and earlier failure

The first input stopped at the old Set-Acl path before a login file or Auth receipt was written. The repair uses only Access/DACL sections, no SACL, owner/group change or Windows administrator elevation. It preflights private directory protection and writeability before masked input, preserves denies, flushes staging content and publishes with a non-overwriting atomic move. The original user's directory DACL SHA256 stayed caad8e6786a8a33a792465634b8a71c2f83c6354e9efcabcc467e559d890f9f2 after real save/trial. The actual token was non-administrator.

Earlier full-launcher synthetic acceptance and fail-before-input evidence remain [positive](../../evidence/readiness-acl-launcher-20261209.json) and [denied](../../evidence/readiness-acl-denied-20261209.json). They used blocked-network Auth mocks and are separate from the new real hosted receipts. The source-only rollback copy remains under tests/tmp/scoped-readiness/acl-rollback-1796784781116. Never rerun its old privileged Set-Acl path or broaden ACLs.

## Reuse and reboot boundary

The two new real processes and subsequent real business-entry processes reused the saved reference without another password prompt. This verifies fresh-process reuse; it does not guarantee a credential will never expire, be revoked or require recovery. No company reboot was performed. After its next normal restart, one read-only Auth login/logout check can verify reboot persistence separately. Do not reboot solely for this check.

Operational rollback is already applied: the dedicated TEST access row is disabled and sessions used here logged out normally. Keep the saved reference protected and the setup launcher closed. Do not delete audit or alter employee/main credentials. The original one-note limit is now permanently restored and must not be re-armed for another trial.
