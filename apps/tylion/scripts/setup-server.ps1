$ErrorActionPreference = 'Stop'
if ($env:COMPUTERNAME -ne 'JEFFERSHIZZLE-D') { throw 'Run this script on JEFFERSHIZZLE-D.' }
$runtimeRoot = 'E:\tylion'
if (Test-Path -LiteralPath (Join-Path $runtimeRoot 'ARCHIVED')) { throw 'Tylion is archived. Read E:\tylion\ARCHIVED.md before restoring it.' }
$credentialPath = 'E:\tylion-secrets\b2-readonly.json'
if (!(Test-Path -LiteralPath $credentialPath)) { throw 'The protected B2 credential file is missing.' }
try { $null = [IO.File]::ReadAllText($credentialPath) | ConvertFrom-Json } catch { throw 'This Windows account cannot read the protected B2 credentials. Run as the server account that owns the folder, or as administrator.' }
$node = (Get-Command node.exe -ErrorAction Stop).Source
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$cloudflared = (Get-Command cloudflared.exe -ErrorAction Stop).Source
if ([version]((& $node --version).TrimStart('v')) -lt [version]'22.12.0') { throw 'Node 22.12 or newer is required.' }
$listener = Get-NetTCPConnection -LocalPort 8170 -State Listen -ErrorAction SilentlyContinue
$reuseApi = $false
if ($listener) {
  try {
    $health = Invoke-RestMethod 'http://127.0.0.1:8170/api/health' -TimeoutSec 5
    $reuseApi = $health.product -eq 'Tylion' -and $health.status -eq 'ok'
  } catch {}
  if (!$reuseApi) {
    foreach ($processId in @($listener.OwningProcess | Select-Object -Unique)) {
      $processName = (Get-Process -Id $processId -ErrorAction SilentlyContinue).ProcessName
      Write-Host "Port 8170 listener: PID $processId, process $processName"
    }
    throw 'Port 8170 is occupied but did not return a healthy Tylion response. No process was stopped. Share the PID and process name with Codex.'
  }
  Write-Host 'Tylion is already healthy on port 8170. Reusing it and continuing tunnel setup.'
} else {
  Push-Location -LiteralPath $runtimeRoot
  try {
    & $npm ci --omit=dev --ignore-scripts
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
  } finally { Pop-Location }
}
$tokenDir = Join-Path $env:USERPROFILE '.cloudflared\tokens'
$tokenPath = Join-Path $tokenDir 'api-tylion.token'
if (!(Test-Path -LiteralPath $tokenPath)) {
  New-Item -ItemType Directory -Path $tokenDir -Force | Out-Null
  Write-Host 'Copy only the Tylion connector token from Cloudflare, not the installation command.'
  $secureToken = Read-Host 'Tylion tunnel token (hidden)' -AsSecureString
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
  try { $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
  if ($token.Length -lt 40 -or $token -notmatch '^[A-Za-z0-9_+/=-]+$') { throw 'Expected only a tunnel token. Nothing started.' }
  New-Item -ItemType File -Path $tokenPath -ErrorAction Stop | Out-Null
  $acl = New-Object System.Security.AccessControl.FileSecurity
  $acl.SetAccessRuleProtection($true, $false)
  $userSid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
  $acl.SetOwner($userSid)
  $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($userSid, 'FullControl', 'Allow'))
  [IO.File]::SetAccessControl($tokenPath, $acl)
  [IO.File]::WriteAllText($tokenPath, $token, [Text.UTF8Encoding]::new($false))
  $token = $null
}
$logDir = Join-Path $runtimeRoot 'logs'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$env:NODE_ENV = 'production'
$healthy = $reuseApi
if (!$reuseApi) {
$api = Start-Process -FilePath $node -ArgumentList 'backend/dist/server.js' -WorkingDirectory $runtimeRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir "api-$stamp.out.log") -RedirectStandardError (Join-Path $logDir "api-$stamp.err.log")
for ($attempt = 0; $attempt -lt 15; $attempt++) {
  Start-Sleep -Seconds 1
  try { $health = Invoke-RestMethod 'http://127.0.0.1:8170/api/health'; if ($health.product -eq 'Tylion' -and $health.status -eq 'ok') { $healthy = $true; break } } catch {}
  if ($api.HasExited) { break }
}
if (!$healthy) { throw "Tylion did not become healthy. Review $logDir. The tunnel was not started." }
$api.Id | Set-Content -LiteralPath (Join-Path $logDir 'api.pid')
}
$existingTunnel = Get-CimInstance Win32_Process -Filter "Name = 'cloudflared.exe'" | Where-Object { $_.CommandLine -like '*api-tylion.token*' }
if (!$existingTunnel) {
  $tunnel = Start-Process -FilePath $cloudflared -ArgumentList @('tunnel', 'run', '--token-file', ('"' + $tokenPath + '"')) -WorkingDirectory $runtimeRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir "tunnel-$stamp.out.log") -RedirectStandardError (Join-Path $logDir "tunnel-$stamp.err.log")
  $tunnel.Id | Set-Content -LiteralPath (Join-Path $logDir 'tunnel.pid')
}
Write-Host 'Tylion is healthy on port 8170. Its tunnel is starting. Tell Codex setup finished so public access can be checked.'
