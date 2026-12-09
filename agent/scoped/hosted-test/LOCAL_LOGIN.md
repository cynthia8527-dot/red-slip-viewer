# One-time local login handoff

The owner has created the one approved hosted TEST alias account. Management metadata confirms a single UUID, email_confirmed_at set, confirmation_sent_at null, no employee profile and no employee allowlist match. Its exact address, UUID, TEST public key and original Windows SID are prepared only in tests/tmp/factory-scoped-test/setup.local.json. Do not create the account again or use management credentials.

## Remaining human operation

The fixed private launcher tests/tmp/scoped-readiness/launch-once-login.cmd is prepared on the original company PC. The first attempt stopped before file save; the repaired real prompt has NOT been reopened. The coordinating conversation should arrange a convenient moment, then open this launcher under the original Windows user. It runs complete-login.ps1 with the prepared private setup reference, validates source hashes and the Windows SID, and invokes the existing save-login.ps1 once.

The person enters the dedicated TEST password they just created in the local masked SecureString prompt and presses Enter once. No password is requested in chat, copied from Chrome, entered by the assistant, passed on a command line or displayed in output. The existing saver stores only DPAPI encryptedPassword in the protected original-user reference. Management password and the rejected signup's pending file are never used.

Immediately afterward, the launcher automatically starts two DISTINCT new Node processes. Each uses probe-protected-login.mjs, the fixed session loader and that explicit protected reference, with environment overrides cleared. Each must authenticate the exact verified TEST UUID and log out successfully before reporting success. Wrong UUID or unconfirmed logout fails closed; no business endpoint, enrollment, permission change, signup or mail endpoint is called. A nonsecret setup-receipt.json records only identity, process IDs and booleans.

No real prompt, real password, real Auth login or server grant was used during this preparation. If a saved login already exists, setup stops before asking again; inspect the reference rather than overwrite it. If verification fails after saving, retain the reference and inspect the result before scheduling any new input.

## What has actually been verified

On the original Windows user, windows-protected-login-preflight.mjs encrypted a NON-CREDENTIAL synthetic marker with real DPAPI. Two fresh processes used the actual protected-login probe and actual session loader to decrypt that same fixture; their Auth responses were mocked with all real network calls forbidden. Both login/logout paths passed without printing marker, ciphertext or token. A wrong-UUID process was rejected and still logged out. Source unit tests verify cleanup, no environment credential override and no false success on logout failure.

This proves local fresh-process DPAPI reuse and program behavior only. It is NOT real dedicated Auth acceptance. After the one human save operation, the prepared launcher can collect the two real Auth receipts automatically, without daily human password entry.

## Reboot boundary

No reboot was performed. Two fresh processes do not constitute reboot acceptance. Keep the same original Windows user and machine; do not restart the company PC just to finish this preparation. After its next normal restart, one new-process read-only login/logout check can verify that boundary separately. Until then do not claim reboot-tested operation.

Full regression baseline 8439389166a2a8885f1be5685683e41e4611184d passed 174/0/0 offline and all four disposable-platform modes. Preparation-only follow-ups reuse that attestation while unknown/business changes still require the full suites. This task does not re-run hosted intake, price or photo acceptance, install migrations, change grants or touch main.

## ACL save repair (2026-12-09)

The owner's first real masked input stopped at the old Set-Acl call with SeSecurityPrivilege before any final protected login file or setup receipt was written. Metadata-only inspection found the original DACL already protected with only the original user and SYSTEM allowed; owner and DACL were unchanged. The exact failed setup process was identified by its known PID and full launcher paths and closed without reading memory. No real credential file was read/decrypted. No true password prompt has been reopened; a further human input requires a fresh convenient-time handoff.

The missed integration boundary was the complete save path under an ordinary Windows token. The repair now performs private-directory protection and a uniquely created write/flush/delete probe BEFORE masked input. It reads/writes only Access/DACL sections via FileSystemAclExtensions. It never requests audit/SACL sections or changes owner/group. Existing correct protection is left byte-identical. Narrowing only retains pre-existing user/SYSTEM FullControl allows and preserves every existing deny, including generic masks; applicable token denies or missing pre-existing rights cause failure before input. Denies become explicit rather than weaker inherited rules. File publication is a flushed staging file and no-overwrite atomic move; SecureString is disposed in finally.

The canonical launch-once-login.cmd is copied byte-for-byte to the original private launcher location. windows-save-launcher-preflight.mjs copied exactly that launcher and all manifest sources into a separate synthetic checkout. The same ordinary Windows user ran it through a real interactive console, entered only the public NON-CREDENTIAL synthetic marker at the actual masked prompt, saved real DPAPI, and completed two fresh processes with the actual session loader and blocked-network Auth mocks. The original directory and owner remained identical; the real protected login file is still absent. A second same-launcher fixture with a deny applicable to the user stopped before input, file save and Auth; its DACL was unchanged. Receipts: ../../evidence/readiness-acl-launcher-20261209.json and ../../evidence/readiness-acl-denied-20261209.json.

The source-only rollback copy is retained locally under tests/tmp/scoped-readiness/acl-rollback-1796784781116, and previous draft commits remain available. Do not run the old privileged Set-Acl path or restore broader ACLs. Operational rollback is to keep the launcher closed; no original protected data or ACL needs restoration.

These are synthetic full-path receipts, not real dedicated Auth or reboot acceptance. The existing approved TEST account is retained. Once the owner consents to one further local masked input, the fixed flow can save it and automatically collect the two real login/logout receipts. No administrator window, new account, server permission change, employee/main change or reboot is needed.

API references: [FileSystemAclExtensions.SetAccessControl](https://learn.microsoft.com/en-us/dotnet/api/system.io.filesystemaclextensions.setaccesscontrol) and [SetSecurityDescriptorSddlForm with selected sections](https://learn.microsoft.com/en-us/dotnet/api/system.security.accesscontrol.objectsecurity.setsecuritydescriptorsddlform).
