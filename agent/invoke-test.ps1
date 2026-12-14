param(
  [Parameter(Mandatory=$true)][string]$OperationFile,
  [switch]$DedicatedScoped,
  [string]$CredentialFile = (Join-Path (Split-Path $PSScriptRoot -Parent) '..\red-slip-viewer\tests\cloud\credentials.local.json')
)
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Text.UTF8Encoding]::new($false)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = Split-Path $PSScriptRoot -Parent
$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'entry.manifest.json') -Raw | ConvertFrom-Json
if($manifest.project_id -ne 'zfcsuxihpakrsohvcwlr' -or $manifest.mode -ne 'test-only' -or $manifest.text_normalization -ne 'utf8-no-bom-lf'){throw 'Unsafe entry manifest'}
foreach($property in $manifest.sha256.PSObject.Properties){
  $path=Join-Path $root $property.Name
  $text=[IO.File]::ReadAllText($path).TrimStart([char]0xFEFF).Replace("`r`n","`n")
  $hash=[Security.Cryptography.SHA256]::Create()
  try{$actual=[BitConverter]::ToString($hash.ComputeHash([Text.UTF8Encoding]::new($false).GetBytes($text))).Replace('-','').ToLowerInvariant()}
  finally{$hash.Dispose()}
  if($actual -ne $property.Value){throw ('Entry version changed: '+$property.Name)}
}
if($DedicatedScoped -and -not $PSBoundParameters.ContainsKey('CredentialFile')){throw 'Dedicated scoped mode requires the original protected dedicated credential reference'}
$operationPath=(Resolve-Path -LiteralPath $OperationFile).Path
$credentialPath=(Resolve-Path -LiteralPath $CredentialFile).Path
$names=@('TEST_CLOUD_CREDENTIAL_FILE','TEST_CLOUD_PROJECT_ID','TEST_CLOUD_PUBLISHABLE_KEY','TEST_CLOUD_EMAIL','TEST_CLOUD_PASSWORD','TEST_CLOUD_ACCESS_TOKEN')
$prior=@{}
foreach($name in $names){$prior[$name]=[Environment]::GetEnvironmentVariable($name,'Process')}
try {
  foreach($name in $names){[Environment]::SetEnvironmentVariable($name,$null,'Process')}
  $env:TEST_CLOUD_CREDENTIAL_FILE=$credentialPath
  if($DedicatedScoped){ & node (Join-Path $PSScriptRoot 'run-test.mjs') $operationPath '--dedicated-scoped' }
  else { & node (Join-Path $PSScriptRoot 'run-test.mjs') $operationPath }
  $result=$LASTEXITCODE
} finally {
  foreach($name in $names){[Environment]::SetEnvironmentVariable($name,$prior[$name],'Process')}
}
exit $result
