param(
 [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$')][string]$UserId,
 [Parameter(Mandatory=$true)][string]$Email
)
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Text.UTF8Encoding]::new($false)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$private=Join-Path $root 'tests\tmp\factory-readonly'
$file=Join-Path $private 'credentials.dpapi.json'
if(Test-Path -LiteralPath $file){throw 'Existing readonly login retained; inspect before replacing it'}
if($Email -notmatch '^[^\s@]+@[^\s@]+$'){throw 'Dedicated account email required'}
Push-Location $root
try{
 $key=& node --input-type=module -e "import {resolveConfig} from './config.js';const c=await resolveConfig({hostname:'cynthia8527-dot.github.io'});if(c.supabaseUrl!=='https://icqdmzndjmxffnlciijs.supabase.co'||!c.supabaseKey.startsWith('sb_publishable_'))process.exit(1);console.log(c.supabaseKey)"
 if($LASTEXITCODE -ne 0){throw 'Published project configuration does not match'}
}finally{Pop-Location}
$secret=Read-Host -Prompt 'Dedicated readonly account password (kept encrypted on this Windows user)' -AsSecureString
if($secret.Length -lt 1){throw 'Empty password; nothing saved'}
New-Item -ItemType Directory -Path $private -Force | Out-Null
$acl=New-Object Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true,$false)
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$acl.SetOwner($sid)
$inherit=[Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit'
foreach($principal in @($sid,[Security.Principal.SecurityIdentifier]::new('S-1-5-18'))){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($principal,'FullControl',$inherit,'None','Allow'))}
Set-Acl -LiteralPath $private -AclObject $acl
$local=@{projectId='icqdmzndjmxffnlciijs';userId=$UserId.ToLowerInvariant();email=$Email.ToLowerInvariant();publishableKey=$key.Trim();encryptedPassword=($secret | ConvertFrom-SecureString)}
[IO.File]::WriteAllText($file,($local | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
$activation=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'activation.example.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$activation.expected_user_id=$UserId.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $private 'activation.local.json'),($activation | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
$secret.Dispose()
Write-Output 'Dedicated login saved encrypted; activation remains disabled. No login or business request sent.'
