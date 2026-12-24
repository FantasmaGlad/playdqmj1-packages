param([Parameter(Mandatory)][string]$Source)
$ErrorActionPreference = "Stop"
$env:SCOOP = Join-Path $env:RUNNER_TEMP "scoop-root"
$scoop = Join-Path (Resolve-Path $Source) "bin\scoop.ps1"
$client = Join-Path $env:SCOOP "shims\playdqmj1"

function Invoke-Step([string]$Step) {
    foreach ($command in Get-Content "commands\scoop\$Step") {
        Write-Output "+ $command"
        & $scoop @($command.Split(" ") | Select-Object -Skip 1)
    }
}

node src/channels/write-commands.ts commands ("0" * 40)
if ($LASTEXITCODE -ne 0) { throw "the commands cannot be written" }
& $scoop config use_external_7zip true
Invoke-Step "install"
$version = & $client --version
if ($version -notmatch "^playdqmj1 \d") { throw "the client does not start: $version" }
Write-Output $version
Invoke-Step "update"
Invoke-Step "remove"
if (Test-Path (Join-Path $env:SCOOP "apps\playdqmj1")) { throw "the removal leaves the client" }
