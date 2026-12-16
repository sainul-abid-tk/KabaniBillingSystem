# Kabani Tech Mini Billing System — Modern Stack

A reference implementation of the supplied Round 2 / Full-Stack Developer practical assessment. This second version adds **Tailwind CSS v4, TanStack Query v5, React Hook Form, Zod validation, Axios, an HTTP-only JWT cookie, current Next.js App Router conventions, and updated backend dependencies**.

> The assessment's specific requirements are retained: separate Auth and Billing services, an API Gateway, MongoDB, JWT authentication, a separate Redis + BullMQ worker, persistent notifications, authenticated Socket.IO delivery, Docker Compose, Nginx/HTTPS, GitHub Actions and Linux deployment. Kafka is intentionally not included because the brief explicitly asks for Redis + BullMQ.

## 1. Stack versions checked on 16 December 2026

| Technology | Version in this project | Purpose |
|---|---:|---|
| Node.js | 26 LTS (Docker image) | Runtime |
| Next.js | 16.5.2 | App Router frontend |
| React / React DOM | 19.3.1 | UI |
| Tailwind CSS | 4.3.5 | Styling |
| TanStack Query | 5.108.7 | Server-state fetching/cache/mutations |
| React Hook Form | 7.93.0 | Form state |
| Zod | 4.6.7 | Frontend schema validation |
| Axios | 1.22.0 | HTTP client and request handling |
| Express | 5.3.0 | Gateway and backend APIs |
| Mongoose | 9.13.6 | MongoDB ODM |
| BullMQ | 6.7.14 | Background jobs |
| ioredis | 6.2.0 | Redis connection |
| Socket.IO | 4.8.4 | Realtime notifications |

Versions were selected from stable npm releases/documentation visible on the date above. Do not replace stable package versions with `canary`, `alpha`, `beta`, or nightly versions for this assessment. Official sources: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Tailwind Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [TanStack Query docs](https://tanstack.com/query/latest/docs/framework/react/overview), [React Hook Form](https://react-hook-form.com/get-started), [Node.js release schedule](https://nodejs.org/en/about/previous-releases).

## 2. What the project contains

- **Frontend:** responsive Ledgerly dashboard, login, customers, invoices, invoice detail/edit and notifications.
- **TanStack Query:** `useQuery` for dashboard/customers/invoices/notifications; `useMutation` for create/update/delete/login/logout; query invalidation after mutations.
- **React Hook Form + Zod:** login, customer and invoice forms; reusable field error component; dynamic invoice rows with `useFieldArray`.
- **Tailwind CSS v4:** PostCSS integration and responsive utility-first styling.
- **Axios:** one shared HTTP client. Cookies are sent using `withCredentials`.
- **API Gateway:** all browser REST requests go through `/api`; the Gateway forwards to Auth or Billing Service.
- **Auth Service:** bcrypt password hashing, JWT signing, HTTP-only JWT cookie, login/logout/me routes.
- **Billing Service:** customer and invoice APIs, backend money calculations in paise, dashboard aggregation and BullMQ producer.
- **Worker:** separate process consumes BullMQ jobs, saves notifications in MongoDB, and asks the Gateway to emit to the user's Socket.IO room.
- **Deployment:** Dockerfiles, Compose, Nginx WebSocket proxy, HTTPS helper and GitHub Actions deployment workflow.

## 3. Architecture

```text
Browser (Next.js)
  | REST /api/* (Axios + HttpOnly cookie)
  v
API Gateway :4000 -------------- Socket.IO :4000/socket.io
  |                                  ^
  | /api/auth/*                      | authenticated JWT cookie
  v                                  |
Auth Service :4001                   |
  |                                  |
  +-- MongoDB users                  |
                                     |
  /api/*                             |
  v                                  |
Billing Service :4002                |
  |                                  |
  +-- MongoDB customers/invoices     |
  |                                  |
  +-- BullMQ Queue                   |
          |                          |
          v                          |
       Redis                         |
          |                          |
          v                          |
   Separate Worker                   |
      |          |                   |
      v          +-- protected internal HTTP --> Gateway
   MongoDB notifications

Nginx :80/:443 -> Next.js, /api -> Gateway, /socket.io -> Gateway
```

For this assessment, Auth and Billing are separate deployable Express services but share one MongoDB deployment/database with separate collections. In larger systems, service-owned databases can be separated. The Gateway currently runs as a single instance; if you scale Gateway horizontally, add the Socket.IO Redis adapter so rooms/events work across Gateway instances.

## 4. Folder structure

```text
kabani-mini-billing/
├── frontend/
│   ├── app/                         # Next.js App Router pages/layout/providers
│   ├── components/                  # UI, form and feature components
│   ├── lib/                         # Axios, query keys, money/date helpers
│   ├── Dockerfile
│   └── package.json
├── services/
│   ├── gateway/src/server.js        # API proxy + authenticated Socket.IO
│   ├── auth-service/src/            # User model, login, JWT cookie, seed
│   └── billing-service/src/         # Customers, invoices, dashboard, queue
├── worker/src/                      # BullMQ consumer and notification model
├── infrastructure/nginx/            # HTTP/TLS reverse proxy configs
├── .github/workflows/deploy.yml     # CI + SSH deployment
├── docker-compose.yml
├── .env.example
└── README.md
```

## 5. Prerequisites

Recommended Windows setup:

1. Install **Node.js 26 LTS** (Node 22 LTS also meets the stated Next.js/Mongoose runtime requirements; Docker uses Node 26).
2. Install Git.
3. Install Docker Desktop for Windows and enable its WSL 2 backend.
4. Start Docker Desktop and wait until its engine is running.
5. Open a new PowerShell window and verify:

```powershell
node --version
docker --version
docker compose version
```

If PowerShell says `docker` is not recognized, Docker Desktop is not installed or its CLI is not on PATH. Install Docker Desktop from [the official Windows instructions](https://docs.docker.com/desktop/setup/install/windows-install/), complete WSL setup if prompted, restart Windows, open Docker Desktop, then open a new terminal.

## 6. Run the entire application locally with Docker (recommended)

Open PowerShell in the extracted project root (the folder containing `docker-compose.yml`).

### 6.1 Create your local environment file

```powershell
Copy-Item .env.example .env
```

Open `.env`. Replace `JWT_SECRET` and `INTERNAL_SERVICE_TOKEN` with different long random secrets. Keep the demo password at least 10 characters. For a local assessment demo, the sample password is `Demo@12345`.

For a quick random secret in PowerShell:

```powershell
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Copy the output to `JWT_SECRET`; run it again for `INTERNAL_SERVICE_TOKEN`.

### 6.2 Build and start containers

```powershell
docker compose up --build -d
```

First build downloads images and npm packages, so the first start can take longer than later starts.

### 6.3 Create the demo admin account

```powershell
docker compose exec auth-service node src/seed.js
```

Default local demo account (change before public deployment):

```text
Email:    admin@billingdemo.com
Password: Demo@12345
```

### 6.4 Open the app

- Application: http://localhost
- Nginx routes frontend traffic to Next.js and `/api` + `/socket.io` to Gateway.

### 6.5 Useful Docker commands

```powershell
# List services and health/status
docker compose ps

# Follow all service logs
docker compose logs -f

# Follow only services relevant to the queue
docker compose logs -f billing-service worker redis gateway

# Restart after environment/config changes
docker compose up --build -d

# Stop containers but preserve database/Redis volumes
docker compose down

# WARNING: removes persistent MongoDB and Redis data too
docker compose down -v
```

## 7. Alternative: run Node processes locally (without Docker for app services)

You still need MongoDB and Redis. The easiest way is to run just those infrastructure dependencies with Docker:

```powershell
docker compose up -d mongodb redis
```

Create `.env` in root and use local service URLs for the host-run Node processes:

```env
MONGO_URI=mongodb://127.0.0.1:27017/mini_billing
REDIS_URL=redis://127.0.0.1:6379
AUTH_SERVICE_URL=http://127.0.0.1:4001
BILLING_SERVICE_URL=http://127.0.0.1:4002
GATEWAY_INTERNAL_URL=http://127.0.0.1:4000
FRONTEND_ORIGIN=http://localhost:3000
PORT=4000
AUTH_PORT=4001
BILLING_PORT=4002
```

Install all dependencies from the root:

```powershell
npm install
npm run install:all
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

Open five separate terminals, all from the project root:

```powershell
npm run dev --prefix services/auth-service
npm run dev --prefix services/billing-service
npm run dev --prefix services/gateway
npm run dev --prefix worker
npm run dev --prefix frontend
```

Seed the demo account in another terminal:

```powershell
npm run seed
```

Open http://localhost:3000.

## 8. End-to-end test order

1. Sign in with the demo account.
2. Open Customers and add a customer with name and email.
3. Open Create invoice.
4. Select the customer, add at least one line item and save.
5. Confirm the invoice details page opens and the invoice is Unpaid.
6. Check the browser's notification area. The worker should process a BullMQ job and a live notification should appear without refreshing.
7. Open Notifications and verify the notification is saved in MongoDB and visible after page refresh.
8. Edit the unpaid invoice and save changes.
9. Mark the invoice Paid. Confirm the browser confirmation dialog appears.
10. Verify a Paid invoice no longer exposes edit action.
11. Verify dashboard totals update after invoice create/status update.

Watch worker and billing logs while testing:

```powershell
docker compose logs -f billing-service worker gateway
```

## 9. API endpoints

All browser-facing REST calls use the API Gateway. Authentication is provided by the HTTP-only `billing_access` cookie.

| Method | URL | Authentication | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | No | Login, set HttpOnly cookie |
| POST | `/api/auth/logout` | No | Clear cookie |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/dashboard` | Yes | Invoice totals + recent invoices |
| GET | `/api/customers` | Yes | List/search customers |
| POST | `/api/customers` | Yes | Create customer |
| GET | `/api/customers/:id` | Yes | Get customer |
| PUT | `/api/customers/:id` | Yes | Update customer |
| DELETE | `/api/customers/:id` | Yes | Delete if not used by an invoice |
| GET | `/api/invoices` | Yes | List/filter invoices |
| POST | `/api/invoices` | Yes | Create invoice + enqueue notification |
| GET | `/api/invoices/:id` | Yes | Invoice details |
| PUT | `/api/invoices/:id` | Yes | Edit only Unpaid invoice |
| PATCH | `/api/invoices/:id/status` | Yes | Mark Paid/Unpaid |
| GET | `/api/notifications` | Yes | Current user's notifications |
| PATCH | `/api/notifications/:id/read` | Yes | Mark notification read |

Import `postman/Mini-Billing.postman_collection.json` into Postman. Run Login first; Postman normally stores the `Set-Cookie` cookie automatically for `localhost`. If needed, open Postman Cookies for `localhost` and confirm `billing_access` exists. The token is HttpOnly and is not copied into a collection variable.

## 10. How the modern frontend is organized

### Tailwind CSS v4

- Installed using `tailwindcss`, `@tailwindcss/postcss` and `postcss`.
- `frontend/postcss.config.mjs` registers `@tailwindcss/postcss`.
- `frontend/app/globals.css` imports Tailwind with `@import "tailwindcss";`.
- Components use utility classes for responsive layouts, states, spacing and typography.

### TanStack Query v5

- `app/providers.js` creates one `QueryClient` with `useState` and provides it to the app.
- `useQuery` handles server data (dashboard, customers, invoices, notifications, current user).
- `useMutation` handles writes (login, create/update/delete customer, create/update invoice, paid status, logout).
- `invalidateQueries` refreshes related data after successful mutations.
- `lib/query-keys.js` centralizes stable query keys.

Example:

```javascript
const { data = [], isPending } = useQuery({
  queryKey: queryKeys.customers(search),
  queryFn: () => api.get("/customers", { params: { search } }),
});
```

### React Hook Form + Zod

- `useForm` manages input values, validation and submission state.
- `zodResolver` connects each Zod schema to React Hook Form.
- `useFieldArray` manages invoice line items without manually maintaining a separate array of form state.
- Client validation improves UX; the backend still validates all values independently.

### Axios

- `lib/api.js` contains one shared Axios instance.
- `withCredentials: true` sends the HttpOnly auth cookie.
- A response interceptor handles 401 responses.
- `api.get/post/put/patch/delete` unwrap the common `{ success, data, message }` API response format.

## 11. Backend implementation notes

### Authentication

- Auth Service hashes passwords with bcryptjs.
- Login signs a JWT with issuer and audience claims.
- JWT is returned as an `HttpOnly`, `SameSite=Lax` cookie; it is not exposed to browser JavaScript.
- The cookie is `HttpOnly` and `SameSite=Lax`. Set `COOKIE_SECURE=true` on the HTTPS server so it also uses the `Secure` attribute; keep it `false` for local `http://localhost` Docker testing.
- Gateway forwards the cookie to Auth/Billing services.
- Gateway Socket.IO middleware verifies the same cookie before joining `user:<userId>` room.
- Logout clears the cookie.

The app uses a cookie rather than localStorage to reduce token exposure to JavaScript. For production hardening, add CSRF protection if you change to cross-site cookie settings or allow state-changing requests from untrusted origins. Keep `SameSite=Lax`, exact CORS allowlists and HTTPS.

### Money calculations

Money is stored as integer **paise**, not floating-point rupees. Example: ₹125.50 = `12550` paise. Frontend converts the entered decimal string to paise and backend ignores all browser-supplied line totals/invoice totals; the server recalculates each line and invoice amount.

### Queue processing

1. Billing Service successfully saves invoice.
2. Billing Service adds `invoice-created` job to BullMQ queue `notifications` in Redis.
3. Worker consumes the job in a separate process.
4. Worker upserts a notification in MongoDB. Unique index on `(userId, invoiceId, type)` prevents duplicate notification records.
5. Worker calls Gateway's private internal emit endpoint using `INTERNAL_SERVICE_TOKEN`.
6. Gateway emits `notification:new` only to the authenticated user's Socket.IO room.
7. Frontend invalidates notification query and shows a toast without refresh.

BullMQ is configured for three attempts with exponential backoff and failed-job retention. If queue publish fails after the invoice was saved, the API indicates `notificationQueued: false`; the invoice remains saved. A production-grade financial workflow should use the **Transactional Outbox Pattern** so invoice persistence and event creation can be reconciled reliably. Duplicate network delivery is possible; consumers/UI should treat persisted notification IDs as idempotency keys.

### Service ownership

- Auth Service owns the User model and auth routes.
- Billing Service owns Customer, Invoice and Notification models and the queue producer.
- Zod request schemas run at the API boundary; controller logic still checks ownership, invoice status and recalculates amounts.
- Worker owns the notification processing task.
- API Gateway handles routing and authenticated realtime transport.

## 12. Deployment to the Linux server Kabani Tech provides

The assessment says the company will provide a Linux test server IP, username, password and domain after application development. The steps below require those actual details; do not guess them.

### 12.1 Prepare the server

On the Ubuntu server (using the company-provided login), install Docker Engine and the Compose plugin using the official instructions: https://docs.docker.com/engine/install/ubuntu/ . Confirm:

```bash
docker --version
docker compose version
```

Open firewall ports 22 (SSH), 80 (HTTP) and 443 (HTTPS). Do not expose service ports 4000/4001/4002, MongoDB 27017 or Redis 6379 publicly; Docker internal networking is used for those services.

### 12.2 DNS

At the DNS provider for the supplied domain, create an **A record** pointing the domain to the test server's public IP. Wait until the domain resolves to that IP before requesting HTTPS.

### 12.3 Deploy source

Clone the GitHub repository into a known directory, for example:

```bash
mkdir -p ~/apps
cd ~/apps
git clone YOUR_GITHUB_REPOSITORY_URL mini-billing
cd mini-billing
cp .env.example .env
nano .env
```

Set:

- Strong random `JWT_SECRET` (32+ characters).
- Different strong `INTERNAL_SERVICE_TOKEN`.
- Strong `SEED_ADMIN_PASSWORD`.
- `FRONTEND_ORIGIN=https://YOUR_DOMAIN`.
- `NEXT_PUBLIC_API_BASE_URL=/api`.
- Leave `NEXT_PUBLIC_SOCKET_URL` empty (Socket.IO uses the same HTTPS origin through Nginx).

Never commit the server `.env` file.

Start the app and seed the demo user:

```bash
docker compose up --build -d
docker compose exec auth-service node src/seed.js
docker compose ps
docker compose logs --tail=100
```

### 12.4 Configure free HTTPS with Let's Encrypt

Let's Encrypt certificates are free. Ensure DNS points to the server and inbound port 80 is reachable. From the project root:

```bash
chmod +x infrastructure/enable-https.sh infrastructure/renew-https.sh
./infrastructure/enable-https.sh YOUR_DOMAIN YOUR_EMAIL
```

The script requests a certificate with the Certbot container, writes `infrastructure/nginx/default.ssl.conf` from the example template and restarts Nginx with the TLS Compose overlay. It uses the named `letsencrypt` and `certbot_www` volumes.

Check:

```bash
docker compose -f docker-compose.yml -f docker-compose.tls.yml ps
docker compose -f docker-compose.yml -f docker-compose.tls.yml logs nginx
```

Open `https://YOUR_DOMAIN`. Confirm HTTP redirects to HTTPS. The HTTPS Nginx config has explicit WebSocket upgrade headers for `/socket.io/`.

Renewal: schedule `infrastructure/renew-https.sh` with cron (for example twice daily) and test renewal with Certbot's dry-run command before relying on the schedule:

```bash
docker compose run --rm certbot renew --dry-run
```

### 12.5 GitHub Actions secrets

The included workflow validates the project on pull requests and main pushes. After successful checks, a push to `main` deploys over SSH.

In GitHub repository → Settings → Secrets and variables → Actions, add:

| Secret | Value |
|---|---|
| `SSH_HOST` | Company-provided server IP/host |
| `SSH_USER` | Company-provided Linux username |
| `SSH_PRIVATE_KEY` | Private key authorized for that user |
| `DEPLOY_PATH` | Full server project path, e.g. `/home/deploy/apps/mini-billing` |

The company may require a different approved authentication method. Prefer a restricted SSH deploy key rather than storing a plain account password. Add the public key to the deploy user's `~/.ssh/authorized_keys` with correct file permissions.

The workflow performs `git pull origin main` and `docker compose up --build -d` on the server. The server repository must be cloned first, its `.env` already created, and the GitHub runner's deploy key must have read access to the repository (deploy key or approved GitHub credentials). Do not put `.env` or secrets in GitHub source files.

### 12.6 Final deployment verification

- [ ] `https://YOUR_DOMAIN` opens without certificate warning.
- [ ] Login and logout work; cookie is HttpOnly and Secure.
- [ ] Dashboard values match invoices.
- [ ] Customer add/edit works.
- [ ] Invoice create/edit works and server recalculates totals.
- [ ] Paid invoices cannot be edited; marking Paid requires confirmation.
- [ ] BullMQ job is added when invoice is created.
- [ ] Worker consumes job and saves Notification in MongoDB.
- [ ] Authenticated user receives Socket.IO notification live.
- [ ] Different user cannot receive another user's notification.
- [ ] Restarting app containers does not erase Mongo data.
- [ ] `docker compose logs worker` has no recurring failures.
- [ ] GitHub Actions validate and deploy jobs pass.

## 13. Submission checklist from the assessment

### End of Day 1

- [ ] GitHub repository shared with the interview panel.
- [ ] Local app demonstrated.
- [ ] Test account documented.
- [ ] Queue and realtime notification flow demonstrated.

### End of Day 2

- [ ] Deployed URL shared.
- [ ] Docker configuration included.
- [ ] CI/CD workflow included.
- [ ] `.env.example` included (never upload `.env`).
- [ ] Demo login details shared securely.
- [ ] README contains setup, architecture, login, API usage, queue processing, Socket.IO, deployment and incomplete features.

## 14. Known assessment-scope limitations

- This is not a full accounting package; tax/VAT calculations, PDF export, payment gateway and email sending are not included because the brief says they are not mandatory.
- The invoice number generator is suitable for a small assessment demo; a production billing system should use an atomic sequence/counter per tenant.
- The local Compose deployment uses a single MongoDB node and single Redis instance. It is not a high-availability production topology.
- Gateway is one Socket.IO instance. Add the Socket.IO Redis adapter before horizontally scaling Gateway replicas.
- Queue insertion happens after MongoDB invoice creation; a transactional outbox is the robust production solution if enqueue failures must never be lost.
- Run dependency/security audits and load/security tests before real production use.

## 15. How to explain the architecture in your demonstration

> I separated authentication and billing into independent Express services and exposed them through one API Gateway. The Next.js frontend uses Axios for HTTP calls, TanStack Query for server-state caching and mutation invalidation, and React Hook Form with Zod for form handling and validation. The Auth Service hashes passwords and issues a JWT in an HTTP-only cookie. The Billing Service validates and calculates all invoice amounts in integer paise. When an invoice is saved, it enqueues a BullMQ job in Redis. A separate worker persists a notification in MongoDB and asks the Gateway to emit a Socket.IO event to the authenticated user's private room. Docker Compose runs the frontend, gateway, services, worker, MongoDB and Redis. Nginx routes HTTP/API/WebSocket traffic, Let's Encrypt provides HTTPS, and GitHub Actions validates and deploys changes to the Linux server.

Be prepared to explain each part and make a small code change yourself; the assessment explicitly says you should be able to explain, debug and modify submitted code independently.
