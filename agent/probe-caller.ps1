param([Parameter(Mandatory=$true)][ValidatePattern('^[A-Za-z0-9-]{8,80}$')][string]$CallerNonce)
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Text.UTF8Encoding]::new($false)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path $PSScriptRoot -Parent
$folder=Join-Path $root ('tests\tmp\caller-probes\'+$CallerNonce)
New-Item -ItemType Directory -Path $folder -Force | Out-Null
$receiptPath=Join-Path $folder 'receipt.json'
function Save-Json($path,$value){[IO.File]::WriteAllText($path,($value|ConvertTo-Json -Depth 12),[Text.UTF8Encoding]::new($false))}
function Invoke-Entry($path){
  $output=& pwsh -NoProfile -File (Join-Path $PSScriptRoot 'invoke-test.ps1') -OperationFile $path
  if($LASTEXITCODE -ne 0){throw 'Entry call failed; inspect this nonce receipt and current record before retrying'}
  $raw=$output -join "`n"
  $value=$raw|ConvertFrom-Json
  # Preserve PostgREST's exact timestamp text even on PowerShell versions that parse dates.
  if($null -ne $value.PSObject.Properties['record']){
    $document=[System.Text.Json.JsonDocument]::Parse($raw)
    try{$value.record.updated_at=$document.RootElement.GetProperty('record').GetProperty('updated_at').GetString()}
    finally{$document.Dispose()}
  }
  if($value.project_id -ne 'zfcsuxihpakrsohvcwlr'){throw 'Unexpected project'}
  return $value
}
$read=Invoke-Entry (Join-Path $PSScriptRoot 'examples\root-probe-read.json')
if($read.record.id -ne 'f620e2cc-2991-4d54-a32e-00aed66c547a' -or $read.record.vendor_id -ne 'd31a0dc7-d0f5-47de-97ed-5960b65702d4' -or $read.record.product_id -ne 'b8785b5d-92a8-4d0d-8cae-fa8002e65007'){throw 'The retained synthetic fixture changed; no probe write sent'}
if(Test-Path -LiteralPath $receiptPath){$receipt=Get-Content -LiteralPath $receiptPath -Raw|ConvertFrom-Json}
else{$receipt=[pscustomobject]@{caller_nonce=$CallerNonce;project_id=$read.project_id;shipment_id=$read.record.id;original_note=$read.record.note;update_request_id=[guid]::NewGuid().ToString();restore_request_id=[guid]::NewGuid().ToString();note_write_confirmed=$false;note_restored=$false;photo_replay_confirmed=$false;completed_at=$null;provenance='Caller label only: verify the main-thread tool invocation separately'};Save-Json $receiptPath $receipt}
if($receipt.caller_nonce -ne $CallerNonce -or $receipt.project_id -ne $read.project_id -or $receipt.shipment_id -ne $read.record.id){throw 'Saved receipt identity does not match this probe'}
$probeNote='majiu-caller-probe:'+ $CallerNonce
if($receipt.note_write_confirmed -and $read.record.note -eq $receipt.original_note){$receipt.note_restored=$true}
elseif($read.record.note -eq $probeNote){$receipt.note_write_confirmed=$true}
elseif($read.record.note -eq $receipt.original_note -and !$receipt.note_write_confirmed){
  $operation=[ordered]@{action='shipment.update';id=$read.record.id;expected_updated_at=$read.record.updated_at;request_id=$receipt.update_request_id;data=@{note=$probeNote}}
  $path=Join-Path $folder 'write.json';Save-Json $path $operation
  $null=Invoke-Entry $path
  $read=Invoke-Entry (Join-Path $PSScriptRoot 'examples\root-probe-read.json')
  if($read.record.note -ne $probeNote){throw 'Probe write not confirmed; no further write sent'}
  $receipt.note_write_confirmed=$true;Save-Json $receiptPath $receipt
}else{throw 'Fixture note differs from the saved original and this nonce; stop for inspection'}
if(!$receipt.note_restored){
  $read=Invoke-Entry (Join-Path $PSScriptRoot 'examples\root-probe-read.json')
  if($read.record.note -ne $probeNote){throw 'Fixture note changed before restoration; stop for inspection'}
  $operation=[ordered]@{action='shipment.update';id=$read.record.id;expected_updated_at=$read.record.updated_at;request_id=$receipt.restore_request_id;data=@{note=$receipt.original_note}}
  $path=Join-Path $folder 'restore.json';Save-Json $path $operation
  $null=Invoke-Entry $path
  $read=Invoke-Entry (Join-Path $PSScriptRoot 'examples\root-probe-read.json')
  if($read.record.note -ne $receipt.original_note){throw 'Original note restoration not confirmed'}
  $receipt.note_restored=$true;Save-Json $receiptPath $receipt
}
$photo=Invoke-Entry (Join-Path $PSScriptRoot 'examples\root-probe-photo-replay.json')
if($photo.replayed -ne $true){throw 'Existing photo replay was not confirmed'}
$receipt.photo_replay_confirmed=$true;$receipt.completed_at=[DateTime]::UtcNow.ToString('o');Save-Json $receiptPath $receipt
[pscustomobject]@{project_id=$receipt.project_id;shipment_id=$receipt.shipment_id;caller_nonce=$CallerNonce;note_write_confirmed=$receipt.note_write_confirmed;note_restored=$receipt.note_restored;photo_replay_confirmed=$receipt.photo_replay_confirmed;completed_at=$receipt.completed_at;requires_main_thread_invocation_evidence=$true;receipt_file=$receiptPath}|ConvertTo-Json -Depth 8
