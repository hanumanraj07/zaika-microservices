# Operating Zaika

## What is verified

The local Compose environment exercises real PostgreSQL, MongoDB, RabbitMQ and HTTP services. Unit tests cover pricing and state authorization. Integration checks cover account escalation prevention, pending/revoked partners, ownership, duplicate checkout, price tampering, competing claims, cancellation, order history, tracking visibility and delivery completion. Browser verification covers customer checkout and role workspaces at desktop/mobile widths. This evidence does not establish production capacity or a security certification.

## Deployment boundary

Only the gateway is exposed. The Compose port binds to loopback. Service and database ports are private to its Docker network. This is a local deployment configuration, not an internet-facing deployment template. MongoDB has no network authentication in this isolated development stack; use authenticated managed databases, TLS and network policies before deployment. Each service image runs as a non-root user.

Use a TLS ingress, set WEB_ORIGIN to your browser origin, and enable ENFORCE_HTTPS. If an ingress proxies requests, configure and test Express trust-proxy for the exact trusted hops before depending on client-IP rate limiting. The current limiter is per-process; use shared storage before multiple gateways. Direct service network access must remain private.

JWTs are limited to HS256, issuer and audience, last two hours, and are held in sessionStorage in the browser. Every authorization uses current account role and approval. Logout clears the browser session; it does not revoke an already copied token. Before sensitive production use, add revocable sessions/refresh-token rotation, recovery, verification and admin MFA. Use a secret manager, dedicated service identities and rotation procedures; do not deploy development credentials.

Security guidance: [Express production security](https://expressjs.com/en/advanced/best-practice-security/). Phone location requirements: [MDN watchPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition).

## Data migration

Existing databases and ignored service environment files are deliberately preserved. The Compose environment uses fresh Zaika volumes. Do not rename a historical database in configuration and assume its data moved.

The current additive schema bootstrap upgrades the original users/orders tables without dropping rows. It is suitable for this development transition. Before a production migration: back up, test restoration, reconcile email case, assign restaurant owners to existing catalogs/orders, and convert schema setup into versioned, reviewed migrations run by one deployment job. Historical unowned restaurants cannot accept orders. Old account tokens are intentionally invalid under the new issuer/audience scheme.

## Orders and failure handling

The order service recalculates prices from the restaurant catalog. Amounts are rounded in paise, including a 5% sample tax and 10% sample coupon. These are development business rules, not a validated tax policy. Payment method is cash on delivery. Add provider webhooks, reconciliation, refund accounting, actual tax calculation and restaurant payouts before accepting online payments.

Order creation requires an Idempotency-Key. Retrying a request with the same customer/key returns its first order; use a new key for a new purchase. Status changes lock the order row. Claims lock the rider and atomically assign only ready unclaimed orders. A rider can hold one active delivery. Owner IDs are snapshotted onto orders; ownership transfer is not implemented.

Order events and changes are persisted in one transaction. The outbox worker confirms RabbitMQ publication before marking delivery. A crash can redeliver messages; the restaurant projection compares event sequence IDs to ignore old events. The projection is advisory, not authority for accepting/picking up orders. Monitor pending outbox rows, broker storage, dead-letter queue depth and consumer lag. Add retention jobs for delivered outbox rows and audit retention rules before public launch.

Location updates use current order authorization. Customers, the assigned rider, the restaurant owner and admins can read active-order coordinates; other users cannot. Unassigned riders only see restaurant pickup information. The map polls every five seconds and labels samples older than a minute stale. Coordinates expire after 24 hours and are not returned once the order is terminal. MongoDB TTL cleanup is asynchronous. Background mobile GPS, route optimization and ETA are not implemented.

## Required launch gates

- Real payment/refund/payout workflows and verified webhook replay handling.
- Account verification, password recovery, session revocation and admin MFA.
- Address geocoding, radius/serviceability validation, restaurant hours and delivery pricing.
- Real review provenance; replace all demonstration ratings/estimates and remote demo imagery.
- Operator cancellation/reassignment, failed delivery/support handling, abuse controls and partner onboarding checks.
- Load tests, resource budgets, autoscaling, shared rate limiting and capped/paginated list APIs (current list caps: 250 restaurants, 100 orders, 200 users).
- External security assessment, production database identities/TLS and secret rotation.
- Structured request/access logs, tracing, metrics, uptime/error/broker alarms and on-call procedures.
- Tested backups/restores, retention policies, disaster recovery and versioned schema migrations.
- A production map/tile provider and usage terms appropriate to traffic. The demo uses OpenStreetMap standard tiles.
- Browser/device accessibility review and real-device GPS tests over HTTPS.

## Commands

Start: `npm run stack:up`. Stop while preserving volumes: `npm run stack:down`. Rebuild after code changes: `npm run stack:up`. Inspect: `docker compose --env-file .env.compose -f infra/compose.yaml ps` and the same command with `logs --tail 100`. Never include environment files or expanded secrets in bug reports.

The public /health checks gateway liveness. Domain /health endpoints check their database readiness. The gateway's health alone does not mean every dependency is healthy.

## Windows workspace rename

The repository has been renamed to `zaika-microservices` on GitHub and its origin updated. The top-level local directory may still have its previous name because the open editor or terminal holds a Windows directory lock. Close terminals/editor sessions rooted in it, open PowerShell in its parent directory, then execute `scripts/rename-workspace.ps1` using its full path. The helper checks that the target is a new sibling directory and never deletes data. Reopen the resulting `Zaika` directory. The old `frontend` and `api-gateway` directories are empty locked shells; all sources moved to `apps/`.
