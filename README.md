# E-commerce Microservices

Personal project: Java 21, Spring Boot, Kafka, MySQL, MongoDB, Docker.
Status: in development (local only).

## Run locally

Create `.env` from the template if needed, then set `MYSQL_ROOT_PASSWORD` to the current MySQL root password (for an existing data volume). Set `JWT_SECRET` to Base64-encoded random data of at least 32 bytes. Keep `.env` private; it is ignored by Git.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Generate a signing key in PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Add the generated value to `JWT_SECRET` in `.env`, then start the databases, Kafka, and all six services:

```powershell
.\start-all.ps1
```

Open the service console at <http://localhost:8080>.
The console supports account registration/sign-in, product search and management, inventory checks/updates, and order placement/history/cancellation. Product and inventory changes require an ADMIN account.
