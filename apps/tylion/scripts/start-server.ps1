param([string]$ProjectRoot = (Split-Path $PSScriptRoot -Parent))
$ErrorActionPreference='Stop'
if(Test-Path -LiteralPath (Join-Path $ProjectRoot 'ARCHIVED')){throw 'Tylion is archived. Read ARCHIVED.md before restoring it.'}
if(-not(Test-Path -LiteralPath (Join-Path $ProjectRoot 'backend\dist\server.js'))){throw 'Build Tylion first.'}
Push-Location -LiteralPath $ProjectRoot
try { $env:NODE_ENV='production'; & node (Join-Path $ProjectRoot 'backend\dist\server.js') } finally { Pop-Location }
