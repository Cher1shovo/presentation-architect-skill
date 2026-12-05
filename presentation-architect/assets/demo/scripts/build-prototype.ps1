[CmdletBinding()]
param(
    [string]$Destination,
    [switch]$StaticOnly
)

$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot
$node = (Get-Command node.exe -ErrorAction Stop).Source
$python = Join-Path $project '.venv\Scripts\python.exe'
if (!$Destination) { $Destination = Join-Path $project 'prototype' }
$Destination = [System.IO.Path]::GetFullPath($Destination)
$stage = Join-Path $Destination '.build'
New-Item -ItemType Directory -Force -Path $stage | Out-Null
$base = Join-Path $stage 'ai-v2x-base.pptx'
$patched = Join-Path $stage 'ai-v2x-morph.pptx'
$deck = Join-Path $Destination 'AI-V2X.pptx'
$preview = Join-Path $Destination 'previews'

function Invoke-Step([string]$Executable, [string[]]$Arguments) {
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Executable failed with exit code $LASTEXITCODE." }
}

Push-Location $project
try {
    Invoke-Step $node @('.\node_modules\typescript\bin\tsc', '--noEmit')
    Invoke-Step $node @('.\src\build-prototype.mts', $base)
    Invoke-Step $python @('.\scripts\morph.py', $base, $patched, '3', '4')
    if ($StaticOnly) {
        Invoke-Step $python @('.\scripts\verify-prototype.py', $patched, '--static-only')
        Write-Output "Static Morph candidate: $patched"
    } else {
        Invoke-Step $python @('.\scripts\powerpoint.py', $patched, $deck, '--preview', $preview, '--trigger', '4', 'InVehicleAlert', 'AlertTrigger')
        Invoke-Step $python @('.\scripts\verify-prototype.py', $deck, '--preview', $preview)
    }
} finally {
    Pop-Location
}
