$ErrorActionPreference = 'Stop'
if ($env:COMPUTERNAME -ne 'JEFFERSHIZZLE-D') { throw 'Run this script on JEFFERSHIZZLE-D.' }
$runtimeRoot = 'E:\tylion'
if (!(Test-Path -LiteralPath (Join-Path $runtimeRoot 'ARCHIVED'))) { throw 'Archive marker is missing; no processes stopped.' }
$nodeIds = @()
$listeners = @(Get-NetTCPConnection -LocalPort 8170 -State Listen -ErrorAction SilentlyContinue)
foreach ($processId in @($listeners | Select-Object -ExpandProperty OwningProcess | Select-Object -Unique)) {
  $running = Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $processId)
  if (!$running) { continue }
  $verified = $running.Name -eq 'node.exe' -and $running.CommandLine -match '(?i)E:[\\/]+tylion[\\/]+backend[\\/]+dist[\\/]+server\.js'
  if (!$verified -and $running.Name -eq 'node.exe' -and $running.CommandLine -match '(?i)(?:^|[\s"])backend[\\/]dist[\\/]server\.js(?:["\s]|$)') {
    try { $health = Invoke-RestMethod 'http://127.0.0.1:8170/api/health' -TimeoutSec 5; $verified = $health.product -eq 'Tylion' } catch {}
  }
  if (!$verified) { throw 'Port 8170 could not be verified as Tylion. No processes were stopped.' }
  $nodeIds += $processId
}
$tunnels = @(Get-CimInstance Win32_Process -Filter "Name = 'cloudflared.exe'" | Where-Object { $_.CommandLine -match '(?i)[\\/]api-tylion\.token(?:["\s]|$)' })
foreach ($processId in $nodeIds) { Stop-Process -Id $processId -ErrorAction Stop; Write-Host "Stopped Tylion server PID $processId." }
foreach ($tunnel in $tunnels) { Stop-Process -Id $tunnel.ProcessId -ErrorAction Stop; Write-Host "Stopped Tylion tunnel PID $($tunnel.ProcessId)." }
$remaining = Get-NetTCPConnection -LocalPort 8170 -State Listen -ErrorAction SilentlyContinue
if ($remaining) { throw 'Port 8170 still has a listener. Report this to Codex.' }
[IO.File]::WriteAllText((Join-Path $runtimeRoot 'archive-complete.txt'),('Archived and stopped on '+(Get-Date -Format o)))
Write-Host 'Tylion is archived and stopped. Its files, protected credentials, and B2 data are preserved. Other apps were not stopped.'
