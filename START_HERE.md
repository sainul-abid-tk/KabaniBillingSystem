# Start here — Windows quick setup

This is the refreshed project folder. It uses Next.js + Tailwind CSS v4 + TanStack Query + React Hook Form/Zod on the frontend, and separate Express services + MongoDB + Redis/BullMQ + Socket.IO on the backend.

## 1. Install the free tools

1. Install Node.js 26 LTS: https://nodejs.org/en/download
2. Install Git: https://git-scm.com/downloads
3. Install Docker Desktop for Windows: https://docs.docker.com/desktop/setup/install/windows-install/
4. During Docker Desktop setup, choose the WSL 2 backend when offered. Complete the WSL setup if the installer requests it. Restart Windows if prompted.
5. Open Docker Desktop and wait until it says the engine is running.
6. Close and reopen PowerShell.

Verify:

```powershell
node --version
docker --version
docker compose version
```

If `docker` is still not recognized, Docker Desktop is not installed correctly or its CLI is not on PATH. Start Docker Desktop, restart the terminal, and verify again.

## 2. Open the extracted folder

In PowerShell, use the path where you extracted this project. Example:

```powershell
cd "E:\Kabani Mechine\kabani-mini-billing-modern"
```

Check that this folder contains `docker-compose.yml`, `frontend`, `services`, and `worker`:

```powershell
Get-ChildItem
```

## 3. Create environment settings

```powershell
Copy-Item .env.example .env
notepad .env
```

For local testing, keep `COOKIE_SECURE=false`. Replace `JWT_SECRET` and `INTERNAL_SERVICE_TOKEN` with long, different random values before any public deployment. Change the demo password if you prefer.

## 4. Build and start everything

Make sure Docker Desktop is running:

```powershell
docker compose up --build -d
```

See service status:

```powershell
docker compose ps
```

Seed the sample user:

```powershell
docker compose exec auth-service node src/seed.js
```

Open http://localhost.

Demo login:

```text
admin@billingdemo.com
Demo@12345
```

## 5. Test the required flow

1. Sign in.
2. Create a customer.
3. Create an invoice with at least one line item.
4. Watch the notification toast appear without refreshing.
5. Open Notifications and verify the saved record.
6. Edit the invoice while it is Unpaid.
7. Mark it Paid after confirming.
8. Verify the Paid invoice cannot be edited.

Watch queue and worker logs:

```powershell
docker compose logs -f billing-service worker gateway
```

## 6. Helpful commands

```powershell
# Status
docker compose ps

# Logs
docker compose logs -f

# Rebuild after you edit the code
docker compose up --build -d

# Stop containers but preserve database and Redis data
docker compose down

# WARNING: this deletes persistent MongoDB and Redis data
docker compose down -v
```

## 7. Read the complete guide

Open `README.md` for architecture, file structure, APIs, frontend library usage, local non-Docker development, deployment to the company-provided Linux server, free HTTPS with Let's Encrypt, GitHub Actions secrets, and the final assessment checklist.
