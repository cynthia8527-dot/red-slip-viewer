# Run only after the company's next normal restart. Never restarts the computer.
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
try {
 if(-not $IsWindows -or $env:COMPUTERNAME -ne 'DESKTOP-TA98K94'){throw 'Original Windows machine required'}
 $root=Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
 $private=Join-Path $root 'tests\tmp\factory-scoped-test'
 $setup=Get-Content -LiteralPath (Join-Path $private 'setup.local.json') -Raw | ConvertFrom-Json
 $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
 if($setup.projectId -ne 'zfcsuxihpakrsohvcwlr' -or $setup.confirmed -ne $true -or $setup.windowsSid -ne $sid){throw 'Original verified Windows user required'}
 $manifest=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'restart.manifest.json') -Raw | ConvertFrom-Json
 if($manifest.project_id -ne 'zfcsuxihpakrsohvcwlr'){throw 'Wrong restart manifest'}
 foreach($property in $manifest.sha256.PSObject.Properties){
  $text=[IO.File]::ReadAllText((Join-Path $root $property.Name)).TrimStart([char]0xFEFF).Replace([string][char]13+[char]10,[string][char]10)
  $actual=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.UTF8Encoding]::new($false).GetBytes($text))).ToLowerInvariant()
  if($actual -ne $property.Value){throw 'Restart source changed'}
 }
 $file=Join-Path $private 'credentials.dpapi.json'
 if(-not (Test-Path -LiteralPath $file -PathType Leaf)){throw 'Existing protected reference required; no new input'}
 $saved=(Get-Item -LiteralPath (Join-Path $private 'setup-receipt.json')).LastWriteTimeUtc
 $boot=(Get-CimInstance -ClassName Win32_OperatingSystem).LastBootUpTime.ToUniversalTime()
 $metadata=@{project_id=$setup.projectId;original_machine=$true;original_windows_user=$true;boot_utc=$boot.ToString('o');saved_receipt_utc=$saved.ToString('o')}
 $output=($metadata | ConvertTo-Json -Compress) | & node (Join-Path $PSScriptRoot 'probe-restart.mjs') $file $setup.userId
 if($LASTEXITCODE -ne 0){throw 'Restart Auth check incomplete'}
 $receipt=$output | ConvertFrom-Json
 $receiptPath=Join-Path $private ('restart-receipt-'+[Guid]::NewGuid().ToString()+'.json')
 $stream=[IO.File]::Open($receiptPath,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes(($receipt|ConvertTo-Json -Depth 6));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
 $output
}catch{Write-Error 'Restart login not verified. Keep the existing reference; no password prompt, restart or permission change was performed.';exit 1}
