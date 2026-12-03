# Local verification — 3 December 2026

Passed on Windows with Node.js 22, Docker Desktop Linux containers and headless Microsoft Edge:

- `npm test`: four domain tests covering server pricing, invalid quantities, unavailable items, ownership and state transitions.
- `npm run build`: production React/Vite build.
- `npm run test:integration`: real PostgreSQL/MongoDB/RabbitMQ service stack; roles, approval/revocation, privilege escalation rejection, restaurant ownership, authoritative prices, idempotent checkout, cancellation, competing rider claims, private tracking and full delivery lifecycle.
- `node tests/browser.cjs`: customer login/checkout/cancellation, restaurant/rider/admin workspaces, mobile signup, keyboard dismissal, desktop/mobile overflow checks and no browser exceptions. Screenshots were inspected; stylesheet precedence, hidden mobile auth controls and rating precision were corrected.
- `node tests/tracking-browser.cjs`: rider geolocation permission and capture using simulated browser coordinates, delivery-service storage, customer map on a mobile viewport, pickup/delivery actions and automatic tracking shutdown.
- `npm audit --omit=dev --audit-level=high`: zero reported vulnerabilities at verification time.
- `git diff --check`: passed.
- Compose readiness: all seven containers started; the four application services and three infrastructure services have health checks. The RabbitMQ consumer populated restaurant order projections and the pending outbox count returned to zero.

The frontend's demo food images are bundled locally and inspected in the browser. Screenshots are in the ignored `artifacts/` directory. Test accounts/orders remain in the isolated local demo stack so it can be explored.

GitHub repository rename and local origin update were verified. These local checks were completed before publication of the implementation. Windows prevented renaming the open top-level workspace and removing its two empty former application folders; `scripts/rename-workspace.ps1` handles the final workspace rename after locks are released.

Not verified by these local checks: real phone GPS/background behavior, production hosting/TLS, load/capacity, live payment flows, external security review or backup recovery. CI is configured; consult GitHub Actions for remote results after publication. See OPERATIONS.md for launch gates.
