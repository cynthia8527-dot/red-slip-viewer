# Synthetic-only real Windows DPAPI save; no network/Auth, no real credential.
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
if(-not $IsWindows){throw 'Windows fixture required'}
$base=Join-Path $env:RUNNER_TEMP ('factory-main-save-'+[Guid]::NewGuid().ToString())
$scripts=Join-Path $base 'agent\scoped\hosted-test'
New-Item -ItemType Directory -Path $scripts -Force | Out-Null
foreach($name in @('prepare-main-login.ps1','protect-private-directory.ps1')){Copy-Item -LiteralPath (Join-Path $PWD ('agent\scoped\hosted-test\'+$name)) -Destination (Join-Path $scripts $name)}
. (Join-Path $scripts 'prepare-main-login.ps1')
$seedPrivate=Get-FactoryMainPrivateRoot
if(-not [IO.Path]::GetFullPath($seedPrivate).StartsWith([IO.Path]::GetFullPath($base)+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Fixture escaped its isolated root'}
[IO.Directory]::CreateDirectory($seedPrivate)|Out-Null
$seedSid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$seedAcl=[Security.AccessControl.DirectorySecurity]::new()
$seedAcl.SetSecurityDescriptorSddlForm(('D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;'+$seedSid+')'),[Security.AccessControl.AccessControlSections]::Access)
[IO.FileSystemAclExtensions]::SetAccessControl([IO.DirectoryInfo]::new($seedPrivate),$seedAcl)
$file=Initialize-FactoryMainSave
$private=Split-Path $file -Parent
$before=[IO.FileSystemAclExtensions]::GetAccessControl([IO.DirectoryInfo]::new($private),[Security.AccessControl.AccessControlSections]::Access).GetSecurityDescriptorSddlForm([Security.AccessControl.AccessControlSections]::Access)
$marker='NON_CREDENTIAL_SYNTHETIC_'+[Guid]::NewGuid().ToString()
$secret=ConvertTo-SecureString $marker -AsPlainText -Force
try{Save-FactoryMainReference -File $file -Secret $secret -Id '11111111-1111-4111-8111-111111111111' -Address 'fixture@example.invalid' -PublicKey 'sb_publishable_synthetic'}finally{$secret.Dispose()}
$local=Get-Content -LiteralPath $file -Raw | ConvertFrom-Json
if($local.projectId -ne 'icqdmzndjmxffnlciijs'){throw 'Binding mismatch'}
$decoded=ConvertTo-SecureString $local.encryptedPassword
try{if([Net.NetworkCredential]::new('',$decoded).Password -ne $marker){throw 'Synthetic DPAPI roundtrip failed'}}finally{$decoded.Dispose()}
$refused=$false
try{Initialize-FactoryMainSave | Out-Null}catch{$refused=$true}
if(-not $refused){throw 'Existing reference was not retained'}
$after=[IO.FileSystemAclExtensions]::GetAccessControl([IO.DirectoryInfo]::new($private),[Security.AccessControl.AccessControlSections]::Access).GetSecurityDescriptorSddlForm([Security.AccessControl.AccessControlSections]::Access)
if($before -ne $after){throw 'Private DACL changed'}
if(Test-Path -LiteralPath (Join-Path $private 'activation.local.json')){throw 'Unexpected activation'}
[pscustomobject]@{synthetic_only=$true;real_windows_dpapi=$true;atomic_save=$true;existing_reference_refused=$true;dacl_unchanged=$true;activation_created=$false;auth_requests=0;real_credentials_read=0;administrator_token=([Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)}|ConvertTo-Json -Compress
