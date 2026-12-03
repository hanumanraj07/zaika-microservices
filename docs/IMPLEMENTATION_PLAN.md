# Zaika implementation plan

Zaika is an independent food delivery application. The initial release targets a complete cash-on-delivery journey; feature parity with a large delivery marketplace remains a multi-release roadmap.

## Delivery sequence

1. Rename product, packages, documentation and repository. Move browser and gateway into `apps/`; retain domain services in `services/`; move the unused root backend into `legacy/` for review. Introduce npm workspaces, shared infrastructure and a repeatable local stack.
2. Secure identity: customer, restaurant, rider and admin roles, pending partner approval, password hashing, expiring tokens, current-account authorization, rate limits and ownership checks. Admin is provisioned from a CLI, never public registration.
3. Complete ordering: authoritative menu prices, server-calculated totals, idempotency, transactional status changes, restaurant acceptance/preparation/ready, atomic rider claim/pickup/delivery, cancellation and status history.
4. Build a distinct responsive UI: customer discovery, menu/cart/checkout, order timeline, restaurant kitchen workspace, rider jobs/location sharing and admin approvals.
5. Add protected live location storage and a customer map. Phone location requires HTTPS, explicit rider permission and an active browser session; native background tracking is later work.
6. Verify real service integration, role boundaries, checkout tampering, competing claims, cancellation and tracking. Add CI, health checks, operational documentation and an honest launch checklist.

## Architecture

- `apps/web`: React customer and role workspaces.
- `apps/api-gateway`: public API boundary and routing.
- `services/user-order-service`: identity and transactional order workflow in PostgreSQL. These remain together initially to avoid introducing distributed transactions; split identity behind a dedicated issuer in a later migration.
- `services/restaurant-service`: MongoDB restaurant ownership and menus.
- `services/delivery-service`: MongoDB delivery location and rider directory.
- `packages/platform`: shared HTTP security and authorization helpers.
- `infra`: containers and deployment configuration.
- `scripts`, `tests`, `docs`: local orchestration, verification and operations.
- `legacy`: original root API, excluded from the runtime and workspace.

## Later releases / launch gates

Payment provider integration and verified webhooks/refunds; phone/email verification and account recovery; address geocoding and serviceability; routing/ETA and automated dispatch; verified reviews; offers with eligibility/budgets; restaurant hours and inventory; support/disputes; push/SMS notifications; native background rider tracking; observability/alerts, backups and restore drills, load tests, external security review and deployment-specific secret management. Do not claim these are implemented until verified.

## Acceptance

A customer can register, discover a restaurant and place a persisted order. Only its approved restaurant owner can prepare it. Only one approved rider can claim it, share location, pick it up and deliver it. Only authorized participants can view its private details or location. Prices and transitions are enforced server-side. The customer sees updates without reloading. Failures are visible and retryable.
