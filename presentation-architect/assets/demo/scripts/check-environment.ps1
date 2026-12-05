[CmdletBinding()]
param([switch]$PowerPoint)

$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot
$python = Join-Path $project '.venv\Scripts\python.exe'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$sample = Join-Path $project 'logs\environment-smoke.pptx'
Push-Location $project
try {
    & $node --version
    & $node '.\node_modules\typescript\bin\tsc' --version
    if ($LASTEXITCODE) { exit 1 }
    & $node '.\node_modules\typescript\bin\tsc' --noEmit
    if ($LASTEXITCODE) { exit 1 }
    & $node '.\scripts\pptx-smoke.cts' $sample
    if ($LASTEXITCODE) { exit 1 }
    $options = @()
    if ($PowerPoint) { $options = @('--run-powerpoint') }
    & $python '.\scripts\check_environment.py' $sample @options
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
