[CmdletBinding()]
param(
    [string]$Python,
    [string]$NpmCli
)

$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot
$node = (Get-Command node.exe -ErrorAction Stop).Source
$runtime = Split-Path (Split-Path (Split-Path $node))
$tools = Join-Path $project '.tools'
$venv = Join-Path $project '.venv'
$venvPython = Join-Path $venv 'Scripts\python.exe'

function Assert-CommandSucceeded([string]$Step) {
    if ($LASTEXITCODE -ne 0) {
        throw "$Step failed with exit code $LASTEXITCODE."
    }
}

Push-Location $project
try {
    if ($NpmCli) {
        $npmCommand = $node
        $npmPrefix = @((Resolve-Path -LiteralPath $NpmCli).Path)
    } else {
        $systemNpm = Get-Command npm.cmd -ErrorAction SilentlyContinue
        if ($systemNpm) {
            $npmCommand = $systemNpm.Source
            $npmPrefix = @()
        } else {
            $npmCommand = $node
            $npmDir = Join-Path $tools 'npm-11.7.0'
            $npmTar = Join-Path $tools 'npm-11.7.0.tgz'
            $npmScript = Join-Path $npmDir 'package\bin\npm-cli.js'
            if (!(Test-Path -LiteralPath $npmScript -PathType Leaf)) {
                New-Item -ItemType Directory -Force -Path $npmDir | Out-Null
                Invoke-WebRequest -Uri 'https://registry.npmjs.org/npm/-/npm-11.7.0.tgz' -OutFile $npmTar -TimeoutSec 60
                tar.exe -xf $npmTar -C $npmDir
                Assert-CommandSucceeded 'Extracting npm'
            }
            $npmPrefix = @($npmScript)
        }
    }
    & $npmCommand @npmPrefix ci --registry https://registry.npmjs.org/ --cache "$tools\npm-cache" --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=30000
    Assert-CommandSucceeded 'Installing JavaScript dependencies'

    if (!(Test-Path -LiteralPath $venvPython -PathType Leaf)) {
        if (!$Python) {
            $bundledPython = Join-Path $runtime 'python\python.exe'
            if (Test-Path -LiteralPath $bundledPython -PathType Leaf) {
                $Python = $bundledPython
            } else {
                $Python = (Get-Command python.exe -ErrorAction Stop).Source
            }
        }
        & $Python -m venv $venv
        Assert-CommandSucceeded 'Creating the Python environment'
    }
    & $venvPython -m pip install --disable-pip-version-check --index-url https://pypi.org/simple --retries 0 --timeout 25 -r requirements.txt
    Assert-CommandSucceeded 'Installing pywin32'
    & $node '.\node_modules\typescript\bin\tsc' --version
    Assert-CommandSucceeded 'Checking TypeScript'
    & $venvPython -c "import platform, pythoncom, win32com.client; from importlib.metadata import version; print('Python', platform.python_version(), '/ pywin32', version('pywin32'))"
    Assert-CommandSucceeded 'Checking pywin32 imports'
} finally {
    Pop-Location
}
