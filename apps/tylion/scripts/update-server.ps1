param([string]$StageRoot = $PSScriptRoot)
$ErrorActionPreference = 'Stop'
if ($env:COMPUTERNAME -ne 'JEFFERSHIZZLE-D') { throw 'Run this script on JEFFERSHIZZLE-D.' }
$runtimeRoot = 'E:\tylion'
if (Test-Path -LiteralPath (Join-Path $runtimeRoot 'ARCHIVED')) { throw 'Tylion is archived. Read E:\tylion\ARCHIVED.md before restoring it.' }
$stage = [IO.Path]::GetFullPath($StageRoot).TrimEnd('\')
if (!$stage.StartsWith('E:\tylion-staging\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Expected a release under E:\tylion-staging.' }
$newPackage = Get-Content -LiteralPath (Join-Path $stage 'package.json') -Raw | ConvertFrom-Json
if ($newPackage.name -ne 'tylion') { throw 'This is not a Tylion release.' }
foreach ($name in @('frontend\index.html','backend\dist\server.js','Setup-Tylion.ps1')) {
  if (!(Test-Path -LiteralPath (Join-Path $stage $name))) { throw "Release is missing $name" }
}
$listeners = @(Get-NetTCPConnection -LocalPort 8170 -State Listen -ErrorAction SilentlyContinue)
$processIds = @($listeners.OwningProcess | Select-Object -Unique)
if ($processIds.Count -gt 1) { throw 'Multiple listeners on 8170; no processes stopped.' }
if ($processIds.Count -eq 1) {
  $health = Invoke-RestMethod 'http://127.0.0.1:8170/api/health' -TimeoutSec 5
  $running = Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $processIds[0])
  $expectedEntry = '(?i)(E:[\\/]+tylion[\\/]+backend[\\/]+dist[\\/]+server\.js|(?:^|[\s"])backend[\\/]dist[\\/]server\.js(?:["\s]|$))'
  if ($health.product -ne 'Tylion' -or $running.Name -ne 'node.exe' -or $running.CommandLine -notmatch $expectedEntry) { throw 'Listener could not be verified as the deployed Tylion process; nothing stopped.' }
}
$backup = Join-Path 'E:\tylion-backups' (Get-Date -Format 'yyyyMMdd-HHmmss-fff')
New-Item -ItemType Directory -Path $backup -ErrorAction Stop | Out-Null
$items = @('frontend','backend','package.json','package-lock.json','.env.example','DEPLOYMENT.md','Setup-Tylion.ps1')
foreach ($name in $items) {
  $source = Join-Path $runtimeRoot $name
  if (Test-Path -LiteralPath $source) { Copy-Item -LiteralPath $source -Destination $backup -Recurse -ErrorAction Stop }
}
if ($processIds.Count -eq 1) {
  Stop-Process -Id $processIds[0] -ErrorAction Stop
  Wait-Process -Id $processIds[0] -Timeout 15 -ErrorAction SilentlyContinue
}
foreach ($name in $items) { Copy-Item -LiteralPath (Join-Path $stage $name) -Destination $runtimeRoot -Recurse -Force -ErrorAction Stop }
Write-Host "Installed Tylion $($newPackage.version). Previous release saved at $backup. External credentials and .env preserved."
& (Join-Path $runtimeRoot 'Setup-Tylion.ps1')
