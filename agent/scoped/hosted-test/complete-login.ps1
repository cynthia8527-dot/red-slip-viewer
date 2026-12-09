param([Parameter(Mandatory=$true)][string]$SetupFile)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
$setup=Get-Content -LiteralPath $SetupFile -Raw | ConvertFrom-Json
if($setup.projectId -ne 'zfcsuxihpakrsohvcwlr' -or $setup.confirmed -ne $true){throw 'Verified dedicated TEST setup required'}
$currentSid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if($currentSid -ne $setup.windowsSid){throw 'Run under the original Windows user'}
$manifest=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'setup.manifest.json') -Raw | ConvertFrom-Json
if($manifest.project_id -ne 'zfcsuxihpakrsohvcwlr'){throw 'Wrong TEST setup manifest'}
foreach($property in $manifest.sha256.PSObject.Properties){
 $text=[IO.File]::ReadAllText((Join-Path $root $property.Name)).TrimStart([char]0xFEFF).Replace([string][char]13+[char]10,[string][char]10)
 $hash=[Security.Cryptography.SHA256]::Create()
 try{$actual=[BitConverter]::ToString($hash.ComputeHash([Text.UTF8Encoding]::new($false).GetBytes($text))).Replace('-','').ToLowerInvariant()}finally{$hash.Dispose()}
 if($actual -ne $property.Value){throw 'TEST setup source changed; stop before password input'}
}
$file=Join-Path $root 'tests\tmp\factory-scoped-test\credentials.dpapi.json'
if(Test-Path -LiteralPath $file){throw 'Existing protected TEST login retained; inspect before repeating setup'}
Write-Host '麻啾 TEST：一次性安全保存登入'
Write-Host '請在下方遮罩欄輸入剛才建立的獨立 TEST 密碼一次；不是公司管理密碼。'
Write-Host '密碼不顯示，僅為目前 Windows 使用者加密保存；完成後自動用兩個全新程序驗登入及登出。'
& (Join-Path $PSScriptRoot 'save-login.ps1') -UserId $setup.userId -Email $setup.email -PublishableKey $setup.publishableKey
$results=@()
foreach($attempt in 1..2){
 $output=& node (Join-Path $PSScriptRoot 'probe-protected-login.mjs') $file $setup.userId
 if($LASTEXITCODE -ne 0){throw 'Protected login saved, but fresh-process verification did not pass. Retain the reference and report this status; do not create another account.'}
 $result=$output | ConvertFrom-Json
 if($result.login_verified -ne $true -or $result.logout_confirmed -ne $true -or $result.user_id -ne $setup.userId){throw 'Dedicated identity verification incomplete'}
 $results+= $result
}
if($results[0].process_id -eq $results[1].process_id){throw 'Two distinct fresh processes required'}
$receipt=@{project_id=$setup.projectId;user_id=$setup.userId;windows_user_match=$true;fresh_processes=$results;password_prompt_count=1;reboot_tested=$false;business_requests=0;grant_changes=0}
$receiptPath=Join-Path (Split-Path $file -Parent) 'setup-receipt.json'
[IO.File]::WriteAllText($receiptPath,($receipt | ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
Write-Host '已保存；兩個新程序登入／登出均通過。沒有修改業務資料或權限。'
Write-Host '可以關閉視窗，後續使用此 Windows 使用者下的加密登入參照。'
