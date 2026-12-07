$ErrorActionPreference='Stop'
Write-Host ('Computer: ' + $env:COMPUTERNAME)
node --version
if($LASTEXITCODE -ne 0){throw 'Node 22.12+ required'}
Write-Host 'Frontend development: 127.0.0.1:5180; API: 127.0.0.1:8170'
Get-NetTCPConnection -LocalPort 5180,8170 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort
