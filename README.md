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

Open the Morrow storefront at <http://localhost:8080>.

The storefront has separate home, shop, product detail, sign-in/registration, bag, orders, account, and admin studio pages. The shop uses product and order APIs through the gateway; bag contents are saved in the current browser. The service status page is available at <http://localhost:8080/services.html>, and the Eureka dashboard at <http://localhost:8761>.

Product photography is loaded from Unsplash and requires an internet connection. This demo supports account registration/sign-in, catalog browsing and search, cart-based order placement, order history and cancellation, and ADMIN-only product and inventory management. Checkout exercises the order service but does not collect payment.
