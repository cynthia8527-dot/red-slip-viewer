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
if(Test-Path -LiteralPath $file){throw 'Existing dedicated TEST login retained; inspect before replacing it'}
if($Email -notmatch '^[^\s@]+@[^\s@]+$'){throw 'Dedicated account email required'}
if($PublishableKey -notmatch '^sb_publishable_'){throw 'TEST public publishable key required; service/secret keys are not accepted'}
$secret=Read-Host -Prompt 'Dedicated TEST account password (kept encrypted on this Windows user)' -AsSecureString
if($secret.Length -lt 1){throw 'Empty password; nothing saved'}
New-Item -ItemType Directory -Path $private -Force | Out-Null
$acl=New-Object Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true,$false)
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$acl.SetOwner($sid)
$inherit=[Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit'
foreach($principal in @($sid,[Security.Principal.SecurityIdentifier]::new('S-1-5-18'))){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($principal,'FullControl',$inherit,'None','Allow'))}
Set-Acl -LiteralPath $private -AclObject $acl
$local=@{projectId='zfcsuxihpakrsohvcwlr';userId=$UserId.ToLowerInvariant();email=$Email.ToLowerInvariant();publishableKey=$PublishableKey.Trim();encryptedPassword=($secret | ConvertFrom-SecureString)}
[IO.File]::WriteAllText($file,($local | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
$secret.Dispose()
Write-Output 'Dedicated TEST login saved encrypted on this Windows user; no login, grant or business request sent.'
