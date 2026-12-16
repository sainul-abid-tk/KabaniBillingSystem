# Linux deployment checklist (assessment Day 2)

The assessment says Kabani Tech will provide the Linux test-server IP, username, password and domain. Do not guess these values. Use only the access they provide.

## Free components used

- Docker Engine, Docker Compose, Nginx, MongoDB Community, Redis, Node.js and the application dependencies are free/open-source.
- Let's Encrypt provides free TLS certificates.
- GitHub Actions has a free allowance subject to the account/repository plan's usage limits.
- The assessment supplies the test server and domain; confirm with the company whether any hosting/domain costs apply outside that test environment.

## 1. Server prerequisites

- Ubuntu/Linux server access from Kabani Tech.
- Domain A record pointing to the server public IP.
- Inbound SSH port 22, HTTP port 80 and HTTPS port 443.
- Docker Engine and Docker Compose plugin installed from the official Docker Ubuntu instructions: https://docs.docker.com/engine/install/ubuntu/
- Do not expose Node services, MongoDB or Redis ports publicly. Only Nginx 80/443 should be public (SSH 22 for administration).

## 2. Get the source onto the server

```bash
mkdir -p ~/apps
cd ~/apps
git clone YOUR_GITHUB_REPOSITORY_URL mini-billing
cd mini-billing
cp .env.example .env
nano .env
```

Set these values in `.env`:

```env
NODE_ENV=production
COOKIE_SECURE=false
JWT_SECRET=PUT_A_LONG_RANDOM_SECRET_HERE
INTERNAL_SERVICE_TOKEN=PUT_A_DIFFERENT_LONG_RANDOM_SECRET_HERE
SEED_ADMIN_NAME=Demo Administrator
SEED_ADMIN_EMAIL=admin@billingdemo.com
SEED_ADMIN_PASSWORD=CHANGE_TO_A_STRONG_PASSWORD
FRONTEND_ORIGIN=https://YOUR_DOMAIN
NEXT_PUBLIC_API_BASE_URL=/api
NEXT_PUBLIC_SOCKET_URL=
```

Generate independent secrets on the Linux server with:

```bash
openssl rand -base64 48
openssl rand -base64 48
```

Do not commit `.env` or paste these secrets into the Git repository.

## 3. Start the HTTP version first

```bash
docker compose up --build -d
docker compose exec auth-service node src/seed.js
docker compose ps
docker compose logs --tail=100
```

The initial application should answer on `http://YOUR_DOMAIN` after DNS is correct. Confirm port 80 is reachable before requesting a certificate.

## 4. Enable free HTTPS

Run from the repository root:

```bash
chmod +x infrastructure/enable-https.sh infrastructure/renew-https.sh
./infrastructure/enable-https.sh YOUR_DOMAIN YOUR_EMAIL
```

After the script completes, edit `.env` and set:

```env
COOKIE_SECURE=true
```

Then restart Auth Service so it issues Secure cookies:

```bash
docker compose up -d --build auth-service gateway frontend
docker compose -f docker-compose.yml -f docker-compose.tls.yml ps
docker compose -f docker-compose.yml -f docker-compose.tls.yml logs nginx
```

Open `https://YOUR_DOMAIN`, sign in again, and verify the browser cookie `billing_access` has both `HttpOnly` and `Secure` attributes. The TLS Nginx config routes `/api/` to the Gateway, `/socket.io/` to Socket.IO (with WebSocket upgrade headers), and `/` to Next.js.

Certificate renewal test:

```bash
docker compose run --rm certbot renew --dry-run
```

Set a cron job on the server to run `infrastructure/renew-https.sh` periodically (for example, twice per day). Check its logs and reload Nginx after renewal.

## 5. GitHub Actions CI/CD

In GitHub → Repository → Settings → Secrets and variables → Actions, add:

- `SSH_HOST`: provided server IP/hostname.
- `SSH_USER`: provided Linux deploy username.
- `SSH_PRIVATE_KEY`: private key authorized for that user.
- `DEPLOY_PATH`: absolute path to the cloned project (for example `/home/deploy/apps/mini-billing`).

The server must have a Git remote credential/deploy key with read access to the repository so `git pull origin main` works. The workflow validates/builds on PRs and pushes; pushes to `main` deploy after validation. Keep the server `.env` file outside version control.

## 6. Final verification

- [ ] HTTPS certificate valid and HTTP redirects to HTTPS.
- [ ] Login/logout and auth cookie work.
- [ ] Customer create/edit works.
- [ ] Invoice create/view/edit works.
- [ ] Server-calculated totals are correct (stored in integer paise).
- [ ] Paid status confirmation works; Paid invoice is not editable.
- [ ] BullMQ job is added to Redis after invoice creation.
- [ ] Separate worker saves notification in MongoDB.
- [ ] Only the authenticated user's Socket.IO room receives the live event.
- [ ] Notifications still appear from the database after reload.
- [ ] MongoDB volume preserves data after container restart.
- [ ] GitHub Actions validation and deployment jobs pass.

## Important

A domain name and a company server are provided by the assessment; Let's Encrypt TLS is free. GitHub Actions is free within the applicable plan allowance. No paid third-party app service is required by this implementation. Confirm server/domain availability and any company policy with Kabani Tech before deploying.
