param(
 [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$')][string]$UserId,
 [Parameter(Mandatory=$true)][ValidateScript({if($_ -match '^codex-[a-z0-9-]+@example\.invalid$'){return $true};$h=[Security.Cryptography.SHA256]::Create();try{$digest=[BitConverter]::ToString($h.ComputeHash([Text.UTF8Encoding]::new($false).GetBytes($_.ToLowerInvariant()))).Replace('-','').ToLowerInvariant();return $digest -eq 'ba2a6b492151c349541768080159dc029dba4b5191cd390b003ccabe4f89ce72'}finally{$h.Dispose()}})][string]$Email,
 [Parameter(Mandatory=$true)][string]$PublishableKey
)
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Text.UTF8Encoding]::new($false)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
$private=Join-Path $root 'tests\tmp\factory-scoped-test'
$file=Join-Path $private 'credentials.dpapi.json'
$statePath=Join-Path $private 'prompt-state.json'
if(Test-Path -LiteralPath $file){throw 'Existing dedicated TEST login retained; inspect before replacing it'}
if($Email -notmatch '^[^\s@]+@[^\s@]+$' -or $PublishableKey -notmatch '^sb_publishable_'){throw 'Dedicated TEST identity and public key required'}
. (Join-Path $PSScriptRoot 'protect-private-directory.ps1')
function Set-FactorySetupStage([string]$Stage){
 [IO.File]::WriteAllText($statePath,(@{stage=$Stage;process_id=$PID;checked_at=[DateTime]::UtcNow.ToString('o');input_redirected=[Console]::IsInputRedirected}|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
}
$secret=$null
$phase='private_directory_preflight'
$stateWritable=$false
try{
 $protection=Initialize-FactoryPrivateDirectory -Path $private
 $probe=Join-Path $private ('.write-probe-'+[Guid]::NewGuid().ToString()+'.tmp')
 $created=$false
 $stream=$null
 try{$stream=[IO.File]::Open($probe,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);$created=$true;$stream.WriteByte(0);$stream.Flush($true)}
 finally{if($null -ne $stream){$stream.Dispose()};if($created -and [IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($probe)) -eq [IO.Path]::GetFullPath($private)){[IO.File]::Delete($probe)}}
 $stateWritable=$true
 if([Console]::IsInputRedirected){throw 'Use the original interactive masked input window'}
 $phase='masked_input'
 [Console]::Title='麻啾 TEST 安全輸入'
 Set-FactorySetupStage 'awaiting_masked_input'
 $secret=Read-Host -Prompt '請輸入剛建立的獨立 TEST 密碼（不顯示）' -AsSecureString
 Set-FactorySetupStage 'input_received'
 if($secret.Length -lt 1){throw 'Empty input; nothing saved'}
 $phase='dpapi_and_atomic_save'
 $local=@{projectId='zfcsuxihpakrsohvcwlr';userId=$UserId.ToLowerInvariant();email=$Email.ToLowerInvariant();publishableKey=$PublishableKey.Trim();encryptedPassword=($secret|ConvertFrom-SecureString)}
 $staging=Join-Path $private ('credentials.staging-'+[Guid]::NewGuid().ToString()+'.dpapi.json')
 $bytes=[Text.UTF8Encoding]::new($false).GetBytes(($local|ConvertTo-Json))
 $stream=$null
 try{$stream=[IO.File]::Open($staging,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}
 finally{if($null -ne $stream){$stream.Dispose()}}
 [IO.File]::Move($staging,$file)
 Set-FactorySetupStage 'protected_reference_saved'
 Write-Output 'Dedicated TEST login saved encrypted on this Windows user; no login, grant or business request sent.'
}catch{
 if($stateWritable){Set-FactorySetupStage ('failed_'+$phase)}
 throw ('Dedicated TEST save stopped during '+$phase+'. No credential values were printed.')
}finally{
 if($null -ne $secret){$secret.Dispose()}
}
