$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
$credentialDir=Join-Path $env:LOCALAPPDATA 'Tylion\credentials'
New-Item -ItemType Directory -Path $credentialDir -Force|Out-Null
$userSid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User
$acl=New-Object System.Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true,$false)
$acl.SetOwner($userSid)
$rule=New-Object System.Security.AccessControl.FileSystemAccessRule($userSid,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
$acl.AddAccessRule($rule)
[IO.Directory]::SetAccessControl($credentialDir,$acl)
$credentials=@{}
foreach($item in @(@{Id='dooky';Bucket='dooky-detective';Name='tylion-dooky-read'},@{Id='scans';Bucket='scans-art';Name='tylion-scans-read'})){
  Write-Host "`nIn B2 create $($item.Name), restricted to $($item.Bucket), with Read Only access."
  Write-Host 'Leave filename prefix and expiration blank. Do not enter a master or write key.'
  $keyId=(Read-Host 'keyID').Trim()
  $secureKey=Read-Host 'applicationKey (hidden)' -AsSecureString
  $pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
  try{$keyValue=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)}
  if($keyId -notmatch '^[A-Za-z0-9]+$' -or $keyValue -notmatch '^[A-Za-z0-9+/=_-]+$'){throw 'Unexpected credential format.'}
  $basic=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($keyId+':'+$keyValue))
  try{$auth=Invoke-RestMethod -Uri 'https://api.backblazeb2.com/b2api/v4/b2_authorize_account' -Headers @{Authorization=('Basic '+$basic)}}catch{throw 'B2 could not validate that key. Nothing saved.'}
  $allowed=$auth.apiInfo.storageApi.allowed
  $caps=@($allowed.capabilities)
  $buckets=@($allowed.buckets)
  if($caps -notcontains 'readFiles' -or $caps -notcontains 'listFiles' -or @($caps|Where-Object {$_ -match '^(write|delete|bypass)' -or $_ -eq 'all'}).Count -gt 0){throw 'Key must have Read Only capabilities. Nothing saved.'}
  if($buckets.Count -ne 1 -or $buckets[0].name -ne $item.Bucket -or $allowed.namePrefix){throw 'Key must be restricted to the named bucket with no filename prefix. Nothing saved.'}
  $credentials[$item.Id]=@{accessKeyId=$keyId;secretAccessKey=$keyValue}
  $keyValue=$null;$auth=$null;$basic=$null
  Write-Host ('Validated read-only access for '+$item.Bucket)
}
$credentialPath=Join-Path $credentialDir 'b2-readonly.json'
[IO.File]::WriteAllText($credentialPath,($credentials|ConvertTo-Json -Depth 4),(New-Object Text.UTF8Encoding($false)))
$credentials=$null
$envPath=Join-Path $projectRoot '.env'
$envText=if(Test-Path -LiteralPath $envPath){[IO.File]::ReadAllText($envPath)}else{[IO.File]::ReadAllText((Join-Path $projectRoot '.env.example'))}
$envText=[regex]::Replace($envText,'(?m)^TYLION_RCLONE_CONFIG=.*\r?\n?','')
$envText=[regex]::Replace($envText,'(?m)^TYLION_CREDENTIALS_FILE=.*\r?\n?','')
$envText=$envText.TrimEnd()+"`r`nTYLION_CREDENTIALS_FILE="+$credentialPath.Replace('\','/')+"`r`n"
[IO.File]::WriteAllText($envPath,$envText,(New-Object Text.UTF8Encoding($false)))
'Read-only keys verified and configured. Restart the Tylion API.'|Set-Content -LiteralPath (Join-Path $credentialDir 'setup-status.txt')
Write-Host 'Read-only setup succeeded. Tell Codex; no files have been uploaded, modified, or deleted.'
Read-Host 'Press Enter to close'
