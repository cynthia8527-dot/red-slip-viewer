@echo off
setlocal
set "FACTORY_SETUP_ROOT=%~dp0..\..\.."
pwsh.exe -NoProfile -NoExit -File "%FACTORY_SETUP_ROOT%\agent\scoped\hosted-test\complete-login.ps1" -SetupFile "%FACTORY_SETUP_ROOT%\tests\tmp\factory-scoped-test\setup.local.json"
endlocal
