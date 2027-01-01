param([Parameter(Mandatory=$true)][string]$OperationFile, [Parameter(Mandatory=$true)][string]$ActivationFile, [Parameter(Mandatory=$true)][string]$CredentialFile)
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Text.UTF8Encoding]::new($false)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$manifest=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if($manifest.mode -ne 'dedicated-scoped' -or $manifest.project_id -ne 'icqdmzndjmxffnlciijs'){throw 'Invalid scoped entry manifest'}
foreach($p in $manifest.sha256.PSObject.Properties){
 $text=[IO.File]::ReadAllText((Join-Path $root $p.Name)).TrimStart([char]0xFEFF).Replace("`r`n","`n")
 $hash=[Security.Cryptography.SHA256]::Create()
 try{$actual=[BitConverter]::ToString($hash.ComputeHash([Text.UTF8Encoding]::new($false).GetBytes($text))).Replace('-','').ToLowerInvariant()}finally{$hash.Dispose()}
 if($actual -ne $p.Value){throw ('Scoped entry changed: '+$p.Name)}
}
& node (Join-Path $PSScriptRoot 'run.mjs') (Resolve-Path -LiteralPath $OperationFile).Path (Resolve-Path -LiteralPath $ActivationFile).Path (Resolve-Path -LiteralPath $CredentialFile).Path
exit $LASTEXITCODE
