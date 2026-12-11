# Preparation only. No Auth, enrollment, activation or business requests.
# Reuses the repaired DACL helper; never use the older readonly Set-Acl saver.
param([string]$UserId,[string]$Email)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
. (Join-Path $PSScriptRoot 'protect-private-directory.ps1')
function Get-FactoryMainPrivateRoot {
 $root=Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
 Join-Path $root 'tests\tmp\factory-readonly'
}
function Initialize-FactoryMainSave {
 $private=Get-FactoryMainPrivateRoot
 $file=Join-Path $private 'credentials.dpapi.json'
 if(Test-Path -LiteralPath $file){throw 'Existing protected main reference retained'}
 [void](Initialize-FactoryPrivateDirectory -Path $private)
 $probe=Join-Path $private ('.write-probe-'+[Guid]::NewGuid().ToString()+'.tmp')
 $stream=$null;$created=$false
 try{$stream=[IO.File]::Open($probe,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);$created=$true;$stream.WriteByte(0);$stream.Flush($true)}
 finally{if($null -ne $stream){$stream.Dispose()};if($created){[IO.File]::Delete($probe)}}
 $file
}
function Save-FactoryMainReference([string]$File,[Security.SecureString]$Secret,[string]$Id,[string]$Address,[string]$PublicKey) {
 if($File -ne (Join-Path (Get-FactoryMainPrivateRoot) 'credentials.dpapi.json') -or $Id -notmatch '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$' -or $Address -notmatch '^[^\s@]+@[^\s@]+$' -or $PublicKey -notmatch '^sb_publishable_' -or $null -eq $Secret -or $Secret.Length -eq 0){throw 'Verified main identity and protected target required'}
 $local=@{projectId='icqdmzndjmxffnlciijs';userId=$Id.ToLowerInvariant();email=$Address.ToLowerInvariant();publishableKey=$PublicKey;encryptedPassword=($Secret|ConvertFrom-SecureString)}
 $staging=Join-Path (Split-Path $File -Parent) ('credentials.staging-'+[Guid]::NewGuid().ToString()+'.dpapi.json')
 $stream=$null
 try{
  $bytes=[Text.UTF8Encoding]::new($false).GetBytes(($local|ConvertTo-Json));$stream=[IO.File]::Open($staging,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true);$stream.Dispose();$stream=$null
  [IO.File]::Move($staging,$File)
 }finally{if($null -ne $stream){$stream.Dispose()};if(Test-Path -LiteralPath $staging){[IO.File]::Delete($staging)}}
}
if($MyInvocation.InvocationName -ne '.'){
 $secret=$null
 try {
  if(-not $IsWindows){throw 'Original Windows user required'}
  if($UserId -notmatch '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$' -or $Email -notmatch '^[^\s@]+@[^\s@]+$'){throw 'Owner-approved actual main Auth identity required'}
  $root=Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
  Push-Location $root
  try{$key=& node --input-type=module -e "import {resolveConfig} from './config.js';const c=await resolveConfig({hostname:'cynthia8527-dot.github.io'});if(c.supabaseUrl!=='https://icqdmzndjmxffnlciijs.supabase.co'||!c.supabaseKey.startsWith('sb_publishable_'))process.exit(1);console.log(c.supabaseKey)";if($LASTEXITCODE -ne 0){throw 'Published main binding changed'}}finally{Pop-Location}
  $file=Initialize-FactoryMainSave
  if([Console]::IsInputRedirected){throw 'Original interactive masked input required'}
  $secret=Read-Host -Prompt 'Approved dedicated MAIN account password (masked, saved only on this Windows user)' -AsSecureString
  Save-FactoryMainReference -File $file -Secret $secret -Id $UserId -Address $Email -PublicKey $key.Trim()
  Write-Output 'Protected main reference saved; no login, grant or activation performed.'
 }catch{throw 'Main setup stopped safely. Existing references retained; no credential values printed.'}
 finally{if($null -ne $secret){$secret.Dispose()}}
}
