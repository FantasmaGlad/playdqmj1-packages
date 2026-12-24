param([Parameter(Mandatory)][string]$Source)
$ErrorActionPreference = "Stop"
$env:SCOOP = Join-Path $env:RUNNER_TEMP "scoop-root"
$scoop = Join-Path (Resolve-Path $Source) "bin/scoop.ps1"
$client = Join-Path $env:SCOOP "shims/playdqmj1"

function Invoke-Scoop([string[]]$Arguments, [string]$Expected) {
    Write-Output "+ scoop $Arguments"
    $output = & $scoop @Arguments *>&1 | Out-String
    Write-Output $output
    if ($LASTEXITCODE -ne 0 -or $output -match "(?m)^ERROR" -or $output -notmatch $Expected) { throw "scoop $Arguments fails" }
}

function Invoke-Step([string]$Step, [string]$Expected) {
    foreach ($command in Get-Content "commands/scoop/$Step") { Invoke-Scoop ($command.Split(" ") | Select-Object -Skip 1) $Expected }
}

node src/channels/write-commands.ts commands ("0" * 40)
if ($LASTEXITCODE -ne 0) { throw "the commands cannot be written" }
New-Item -ItemType Directory -Force (Split-Path $client) | Out-Null
Invoke-Scoop "config", "use_external_7zip", "true"
Invoke-Scoop "config", "last_update", (Get-Date -Format o)
Invoke-Step "install" "'playdqmj1' .* was installed successfully"
$version = & $client --version
if ($LASTEXITCODE -ne 0 -or $version -notmatch "^playdqmj1 \d") { throw "the client does not start: $version" }
Write-Output $version
Invoke-Step "update" "playdqmj1: .* \(latest version\)"
Invoke-Step "remove" "'playdqmj1' was uninstalled"
if (Test-Path (Join-Path $env:SCOOP "apps/playdqmj1")) { throw "the removal leaves the client" }
