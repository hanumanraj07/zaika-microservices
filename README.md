# Zaika Microservices

An independent food delivery application built with React, Node.js 22+, Express, PostgreSQL, MongoDB, RabbitMQ and an API gateway. Includes customer, restaurant, rider and admin workspaces.

## Architecture

```text
React storefront and role workspaces (apps/web)
                       |
             API gateway (:4000)
          /            |             \
 User / Order     Restaurant       Delivery
    (:5001)         (:5002)         (:5003)
       |               |               |
  PostgreSQL        MongoDB         MongoDB
       |
 Transactional outbox -> RabbitMQ -> Restaurant order projection
```

- `apps/web/`: responsive discovery, menu, cart, authentication and role workspaces.
- `apps/api-gateway/`: public API routing and production frontend hosting.
- `services/`: independently running domain services and their persistence.
- `packages/platform/`: shared HTTP security and authorization helpers.
- `infra/`: Docker image and Compose environment.
- `scripts/`, `tests/`, `docs/`: development tools, verification and operations.
- `legacy/`: retired duplicate root API, excluded from the runtime.

## Setup & Running

Requires Node.js 22+ and Docker Desktop with Linux containers.

```sh
npm ci
npm run stack:up
npm run seed:local
```

Open **http://localhost:4000**. The local stack creates isolated persistent databases and generates ignored secrets in `.env.compose`. Existing databases are not renamed or deleted.

The optional local seed creates nine sample restaurants, 27 menu items and these approved demonstration accounts:

| Role | Email |
| --- | --- |
| Customer | customer@zaika.test |
| Restaurant | restaurant@zaika.test |
| Rider | rider@zaika.test |
| Admin | admin@zaika.test |

The randomly generated shared demo password is in **`.env.demo`**. Never publish this file. Seeding restores demo menu availability and resets demo account passwords; use it only in a disposable development environment.

```sh
npm run stack:down       # stop containers; preserve volumes
npm run stack:up         # rebuild and wait for service health
```

For manual development, copy each service's `.env.example` and `apps/api-gateway/.env.example` to `.env`, configure database/broker connections, then run `npm run dev` from the repository root. Stop Compose first if using the same ports. Vite proxies `/api` to port 4000; the default browser API URL is relative.

## Services & Endpoints

### 1. API Gateway (`apps/api-gateway/`, port 4000)

Serves the built frontend and proxies API requests to domain services. Only this service is exposed by Compose.

- `GET /health`: gateway liveness.
- `/api/auth/*`, `/api/orders/*`, `/api/admin/*`: user/order service.
- `/api/restaurants/*`: restaurant service.
- `/api/tracking/*`, `/api/riders/*`: delivery service.

### 2. User Order Service (`services/user-order-service/`, port 5001)

Owns PostgreSQL identity, approvals, orders, history and transactional outbox. Every authorized request uses the account's current role and approval state.

- `GET /health`: database readiness.
- `POST /api/auth/register`: customer signup or pending restaurant/rider application; public admin signup is prohibited.
- `POST /api/auth/login`: receive an expiring JWT and account details.
- `GET /api/auth/me`: current account.
- `POST /api/orders`: customer checkout; requires `Idempotency-Key`, a full delivery address and menu item IDs/quantities. Prices and totals are recalculated server-side.
- `GET /api/orders`: orders visible to the authenticated role.
- `GET /api/orders/available`: ready, unassigned pickups for approved riders; excludes customer addresses.
- `GET /api/orders/:id`: an authorized order and its history.
- `PATCH /api/orders/:id/cancel`: customer cancellation before acceptance.
- `PATCH /api/orders/:id/status`: authorized restaurant preparation or rider delivery transition.
- `POST /api/orders/:id/claim`: atomic rider assignment; one active delivery per rider.
- `GET /api/admin/users`: admin account directory.
- `PATCH /api/admin/users/:id/approval`: approve or revoke partner access.

Provision a real admin with `node scripts/create-admin.cjs`, supplying `ADMIN_EMAIL`, `ADMIN_NAME` and a strong `ADMIN_PASSWORD` through environment variables. Existing accounts are not silently promoted.

### 3. Restaurant Service (`services/restaurant-service/`, port 5002)

Owns MongoDB restaurant/menu records and consumes `zaika.order-events` into an idempotent advisory projection. PostgreSQL remains authoritative for order transitions.

- `GET /health`: database readiness.
- `GET /api/restaurants`: restaurant catalog.
- `GET /api/restaurants/mine`: approved owner's restaurants.
- `POST /api/restaurants`: create an owned restaurant.
- `GET /api/restaurants/:id`: restaurant details.
- `PATCH /api/restaurants/:id`: owner opens or pauses new orders.
- `GET /api/restaurants/:id/foods`: menu.
- `POST /api/restaurants/:id/foods`: owner adds an item.
- `PATCH /api/restaurants/:id/foods/:foodId`: owner updates an item, including availability.

### 4. Delivery Service (`services/delivery-service/`, port 5003)

Owns MongoDB location records and validates access through the current order assignment.

- `GET /health`: database readiness.
- `GET /api/tracking/:id`: active-order location for authorized participants/admin.
- `PUT /api/tracking/:id`: assigned rider submits valid coordinates and accuracy.
- `GET /api/riders`, `GET /api/riders/:id`: admin-only rider directory.

## Try the order journey

1. Customer browses, adds food, optionally applies `ZAIKA10`, enters an address and places a cash-on-delivery order.
2. Restaurant accepts, starts cooking and marks it ready.
3. Rider claims the pickup, optionally shares location, confirms pickup and marks delivery complete after collecting cash.
4. Customer sees the timeline and map update automatically.
5. Admin approves new partners in the approvals workspace.

Live GPS requires HTTPS on a phone, rider permission and an active browser page. The customer map polls every five seconds and labels stale coordinates. Tracking is hidden after completion; stored coordinates expire after 24 hours. Native background tracking is not implemented.

## Checks & Status

```sh
npm test
npm run build
npm run test:integration       # running, seeded local stack required
node tests/browser.cjs         # Microsoft Edge; writes ignored screenshots
node tests/tracking-browser.cjs
npm audit --omit=dev --audit-level=high
```

Local domain, real-service integration, desktop/mobile browser and simulated GPS tests passed. GitHub Actions is configured to build, test, start the stack and verify integration; check the workflow for remote results.

This is a working development foundation, **not yet a complete production marketplace**. Payments/refunds, account recovery/verification, serviceability, genuine reviews, automated dispatch/ETA, notifications and deployment hardening remain. Demo ratings, prices, delivery estimates and imagery are illustrative.

See the [implementation plan](docs/IMPLEMENTATION_PLAN.md), [launch checklist](docs/OPERATIONS.md), [verification record](docs/VERIFICATION.md) and [image sources](docs/ASSETS.md).

The GitHub repository is [hanumanraj07/zaika-microservices](https://github.com/hanumanraj07/zaika-microservices). Windows may keep the open local workspace directory locked; close its editor/terminal sessions and run `scripts/rename-workspace.ps1` from the parent directory to finish its rename.
