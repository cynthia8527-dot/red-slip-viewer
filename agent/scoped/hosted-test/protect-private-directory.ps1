function Initialize-FactoryPrivateDirectory {
 param([Parameter(Mandatory=$true)][string]$Path)
 $section=[Security.AccessControl.AccessControlSections]::Access
 $inherit=[Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit'
 $full=[Security.AccessControl.FileSystemRights]::FullControl
 $identity=[Security.Principal.WindowsIdentity]::GetCurrent()
 $sid=$identity.User
 $system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
 $allowed=@($sid.Value,$system.Value)
 $tokenSids=@($sid.Value,'S-1-1-0')+@($identity.Groups|ForEach-Object {$_.Value})
 $target=[IO.Path]::GetFullPath($Path)
 [IO.Directory]::CreateDirectory($target) | Out-Null
 $directory=[IO.DirectoryInfo]::new($target)
 if(($directory.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'Private directory cannot be a reparse point'}
 $acl=[IO.FileSystemAclExtensions]::GetAccessControl($directory,$section)
 $before=$acl.GetSecurityDescriptorSddlForm($section)
 $rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
 $denies=@($rules|Where-Object {$_.AccessControlType -eq 'Deny'})
 if($rules.Count -eq 0 -or @($denies|Where-Object {$tokenSids -contains $_.IdentityReference.Value}).Count -gt 0){throw 'Private access is denied to this user; no DACL change attempted'}
 foreach($principal in $allowed){
  $matching=@($rules|Where-Object {$_.AccessControlType -eq 'Allow' -and $_.IdentityReference.Value -eq $principal -and ($_.FileSystemRights -band $full) -eq $full})
  $folder=@($matching|Where-Object {($_.PropagationFlags -band [Security.AccessControl.PropagationFlags]::InheritOnly) -eq 0}).Count -gt 0
  $children=@($matching|Where-Object {($_.InheritanceFlags -band $inherit) -eq $inherit -and ($_.PropagationFlags -band [Security.AccessControl.PropagationFlags]::NoPropagateInherit) -eq 0}).Count -gt 0
  if(-not $folder -or -not $children){throw 'Required private rights are not already present; refusing to broaden the DACL'}
 }
 $allows=@($rules|Where-Object {$_.AccessControlType -eq 'Allow'})
 $exact=$acl.AreAccessRulesProtected -and $allows.Count -eq 2 -and @($allows|Where-Object {$allowed -notcontains $_.IdentityReference.Value -or $_.FileSystemRights -ne $full -or $_.InheritanceFlags -ne $inherit -or $_.PropagationFlags -ne 'None' -or $_.IsInherited}).Count -eq 0
 if(-not $exact){
  # Load and persist Access only. Preserve every existing deny; never touch owner/group/audit.
  $raw=[Security.AccessControl.RawSecurityDescriptor]::new($before)
  $rawAcl=[Security.AccessControl.RawAcl]::new([byte]2,($denies.Count+2))
  foreach($ace in $raw.DiscretionaryAcl){
   if($ace.AceType -eq [Security.AccessControl.AceType]::AccessDenied){
    # Preserve generic access masks and all deny flags; explicit deny is never weaker.
    $binary=[byte[]]::new($ace.BinaryLength)
    $ace.GetBinaryForm($binary,0)
    $copy=[Security.AccessControl.GenericAce]::CreateFromBinaryForm($binary,0)
    $copy.AceFlags=[Security.AccessControl.AceFlags]([int]$copy.AceFlags -band 239)
    $rawAcl.InsertAce($rawAcl.Count,$copy)
   }elseif($ace.AceType -ne [Security.AccessControl.AceType]::AccessAllowed){throw 'Unsupported DACL rule; no change attempted'}
  }
  foreach($principal in @($sid,$system)){
   $allow=[Security.AccessControl.CommonAce]::new([Security.AccessControl.AceFlags]'ContainerInherit,ObjectInherit',[Security.AccessControl.AceQualifier]::AccessAllowed,[int]$full,$principal,$false,$null)
   $rawAcl.InsertAce($rawAcl.Count,$allow)
  }
  $raw.DiscretionaryAcl=$rawAcl
  $raw.SetFlags([Security.AccessControl.ControlFlags]($raw.ControlFlags -bor [Security.AccessControl.ControlFlags]::DiscretionaryAclPresent -bor [Security.AccessControl.ControlFlags]::DiscretionaryAclProtected))
  $desired=[Security.AccessControl.DirectorySecurity]::new()
  $desired.SetSecurityDescriptorSddlForm($raw.GetSddlForm($section),$section)
  [IO.FileSystemAclExtensions]::SetAccessControl($directory,$desired)
 }
 $afterAcl=[IO.FileSystemAclExtensions]::GetAccessControl($directory,$section)
 $afterRules=@($afterAcl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
 $afterAllows=@($afterRules|Where-Object {$_.AccessControlType -eq 'Allow'})
 $beforeDeny=@($denies|ForEach-Object {($_.IdentityReference.Value,[int]$_.FileSystemRights,[int]$_.InheritanceFlags,[int]$_.PropagationFlags)-join '|'}|Sort-Object)
 $afterDeny=@($afterRules|Where-Object {$_.AccessControlType -eq 'Deny'}|ForEach-Object {($_.IdentityReference.Value,[int]$_.FileSystemRights,[int]$_.InheritanceFlags,[int]$_.PropagationFlags)-join '|'}|Sort-Object)
 if(-not $afterAcl.AreAccessRulesProtected -or $afterAllows.Count -ne 2 -or @($afterAllows|Where-Object {$allowed -notcontains $_.IdentityReference.Value -or $_.FileSystemRights -ne $full -or $_.InheritanceFlags -ne $inherit -or $_.PropagationFlags -ne 'None' -or $_.IsInherited}).Count -ne 0 -or ($beforeDeny -join ';') -cne ($afterDeny -join ';')){throw 'Private DACL verification failed before password input'}
 return [pscustomobject]@{verified=$true;changed=(-not $exact);before=$before;after=$afterAcl.GetSecurityDescriptorSddlForm($section);sections='Access';denies_preserved=$denies.Count;audit_read_or_write=$false;owner_changed=$false}
}
