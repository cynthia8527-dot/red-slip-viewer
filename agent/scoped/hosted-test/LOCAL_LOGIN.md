# One-time local login handoff

The owner has created the one approved hosted TEST alias account. Management metadata confirms a single UUID, email_confirmed_at set, confirmation_sent_at null, no employee profile and no employee allowlist match. Its exact address, UUID, TEST public key and original Windows SID are prepared only in tests/tmp/factory-scoped-test/setup.local.json. Do not create the account again or use management credentials.

## Remaining human operation

The private launcher tests/tmp/scoped-readiness/launch-once-login.cmd is prepared on the original company PC and has NOT been opened. The coordinating conversation should arrange a convenient moment, then open this launcher under the original Windows user. It runs complete-login.ps1 with the prepared private setup reference, validates source hashes and the Windows SID, and invokes the existing save-login.ps1 once.

The person enters the dedicated TEST password they just created in the local masked SecureString prompt and presses Enter once. No password is requested in chat, copied from Chrome, entered by the assistant, passed on a command line or displayed in output. The existing saver stores only DPAPI encryptedPassword in the protected original-user reference. Management password and the rejected signup's pending file are never used.

Immediately afterward, the launcher automatically starts two DISTINCT new Node processes. Each uses probe-protected-login.mjs, the fixed session loader and that explicit protected reference, with environment overrides cleared. Each must authenticate the exact verified TEST UUID and log out successfully before reporting success. Wrong UUID or unconfirmed logout fails closed; no business endpoint, enrollment, permission change, signup or mail endpoint is called. A nonsecret setup-receipt.json records only identity, process IDs and booleans.

No real prompt, real password, real Auth login or server grant was used during this preparation. If a saved login already exists, setup stops before asking again; inspect the reference rather than overwrite it. If verification fails after saving, retain the reference and inspect the result before scheduling any new input.

## What has actually been verified

On the original Windows user, windows-protected-login-preflight.mjs encrypted a NON-CREDENTIAL synthetic marker with real DPAPI. Two fresh processes used the actual protected-login probe and actual session loader to decrypt that same fixture; their Auth responses were mocked with all real network calls forbidden. Both login/logout paths passed without printing marker, ciphertext or token. A wrong-UUID process was rejected and still logged out. Source unit tests verify cleanup, no environment credential override and no false success on logout failure.

This proves local fresh-process DPAPI reuse and program behavior only. It is NOT real dedicated Auth acceptance. After the one human save operation, the prepared launcher can collect the two real Auth receipts automatically, without daily human password entry.

## Reboot boundary

No reboot was performed. Two fresh processes do not constitute reboot acceptance. Keep the same original Windows user and machine; do not restart the company PC just to finish this preparation. After its next normal restart, one new-process read-only login/logout check can verify that boundary separately. Until then do not claim reboot-tested operation.

Full regression baseline 8439389166a2a8885f1be5685683e41e4611184d passed 174/0/0 offline and all four disposable-platform modes. Preparation-only follow-ups reuse that attestation while unknown/business changes still require the full suites. This task does not re-run hosted intake, price or photo acceptance, install migrations, change grants or touch main.
