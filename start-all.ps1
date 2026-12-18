$ErrorActionPreference = "Stop"

$envFile = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envFile)) {
    throw "Missing .env. Copy .env.example to .env and configure the required values."
}

foreach ($line in Get-Content $envFile) {
    $entry = $line.Trim()
    if (-not $entry -or $entry.StartsWith("#")) {
        continue
    }
    if ($entry -notmatch "^([A-Za-z_][A-Za-z0-9_]*)=(.*)$") {
        throw "Invalid .env entry. Use KEY=value lines without quotes."
    }
    [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], "Process")
}

if ([string]::IsNullOrWhiteSpace($env:MYSQL_ROOT_PASSWORD)) {
    throw "MYSQL_ROOT_PASSWORD must be set in .env."
}
if ([string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
    throw "JWT_SECRET must be set in .env."
}
try {
    $jwtKey = [Convert]::FromBase64String($env:JWT_SECRET)
} catch {
    throw "JWT_SECRET must be a Base64-encoded key."
}
if ($jwtKey.Length -lt 32) {
    throw "JWT_SECRET must decode to at least 32 bytes."
}

docker compose up -d
if ($LASTEXITCODE -ne 0) {
    throw "Failed to start infrastructure services with Docker Compose."
}

$services = "discovery-server","user-service","product-service","inventory-service","api-gateway","order-service"
foreach ($s in $services) {
    Start-Process powershell -WorkingDirectory "$PSScriptRoot\$s" -ArgumentList "-NoExit","-Command",".\gradlew.bat bootRun"
    if ($s -eq "discovery-server") { Start-Sleep -Seconds 25 } else { Start-Sleep -Seconds 8 }
}