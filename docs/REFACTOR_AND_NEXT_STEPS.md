# Refactor Notes and Next Steps

Date: 2026-03-14

## Frontend Base (Phase 1)

This phase prepares a clean, maintainable base with JS + HTML + CSS first, and keeps Tailwind as compatibility support for legacy pages during migration.

### New base structure

- `frontend/css/base.css`
  - Core design tokens (`--kb-*`), reset, app shell, top navigation, dropdown, search, cart button.
  - Responsive base behavior for mobile/desktop nav.
- `frontend/css/landing.css`
  - Dedicated styling for the landing page (no utility-class dependency).
- `frontend/js/ui/shell.js`
  - Shared UI shell renderer (`renderNav`) separated from route/business logic.
- `frontend/js/main.js`
  - App orchestration kept in one place.
  - Shell rendering delegated to `ui/shell.js`.
- `frontend/js/views/landing.js`
  - Recrafted to clean semantic structure using scoped classes.
- `frontend/index.html`
  - Neutral body base; visual defaults come from CSS foundation.

### Layout plan (target architecture)

- `ui/*`:
  - reusable visual shell/components only (no domain logic)
- `hooks/*`:
  - cross-page behavior helpers (`session`, `asyncAction`, future form/state hooks)
- `views/*`:
  - page composition layer, calls services/hooks, mounts UI fragments
- `services/*` (next):
  - API/domain logic extraction from page views
- `css/*`:
  - base tokens + page-scoped stylesheets; Tailwind utilities phased down page-by-page

### Tailwind usage strategy

- Current state: mixed mode (legacy pages still utility-heavy).
- New rule for recraft work: default to scoped CSS classes; utility classes only where migration is pending.
- Migration sequence:
  1. app shell + landing (completed)
  2. browse + cart
  3. orders + profile
  4. dashboards (farmer/admin/delivery)
  5. remove Tailwind dependency after full page migration

## What Was Refactored

### Frontend hooks/utilities

- Added `frontend/js/hooks/session.js`
  - `requireAuth(...)` centralizes auth + role checks and redirection.
- Added `frontend/js/hooks/asyncAction.js`
  - `runSafe(...)` centralizes async error handling + toast messaging.

### Frontend pages updated

- `frontend/js/views/admin-dashboard.js`
  - Uses `requireAuth` instead of local guard duplication.
  - Uses `runSafe` for data loading and approve-return actions.
- `frontend/js/views/delivery-portal.js`
  - Uses `requireAuth` for role gating.
  - Uses `runSafe` for load + assignment status transitions.
- `frontend/js/views/farmer-dashboard.js`
  - Uses `requireAuth` for farmer/admin guard handling.
  - Uses `runSafe` in key order/product action handlers.
- `frontend/js/views/orders.js`
  - Uses `requireAuth` for login gating.
  - Uses `runSafe` in reorder/cancel/return action paths.
- `frontend/js/views/profile.js`
  - Uses `requireAuth` at entry.
  - Uses `runSafe` for addresses/payments create/delete flows.
- `frontend/js/views/landing.js`
  - Recrafted to scoped CSS class structure (reduced utility-class dependence).
- `frontend/js/views/browse.js`
  - Recrafted page scaffold (`browse.css`) with plain CSS-first layout.
- `frontend/js/components/ProductCard.js`
  - Fixed missing imports causing runtime risk.
  - Recrafted card/stepper classes using `product-card.css`.
- `frontend/js/views/cart.js`
  - Supports guest cart rendering/editing without login.
  - Enforces login only on checkout action.
  - On successful OTP login, syncs guest cart to server cart before placing order.
- `frontend/js/views/cart/loginOtpModal.js`
  - Added compact OTP login modal for checkout gating (mobile/email identifier + OTP).

### Frontend base shell updates

- Added `frontend/css/base.css`
  - App shell tokens and nav/search/dropdown/cart primitives.
- Added `frontend/js/ui/shell.js`
  - Centralized top-nav rendering logic separated from route orchestration.
- `frontend/js/main.js`
  - Delegates shell rendering to `ui/shell.js`.
- Added page styles:
  - `frontend/css/landing.css`
  - `frontend/css/browse.css`
  - `frontend/css/product-card.css`
  - `frontend/css/cart.css`

### Guest Cart + Checkout Auth Flow

- Guests can browse and add/remove cart items without authentication.
- Cart totals for guests are computed locally with the same baseline billing rules (MRP, discount, handling, delivery thresholds).
- Clicking checkout in cart now:
  1. opens OTP login modal if user is not logged in,
  2. verifies OTP,
  3. syncs guest cart items to authenticated server cart,
  4. opens checkout details (address/payment/slot) for order placement.
- Added cart sync on app run for logged-in consumers with pending guest cart items.

### Backend utilities

- Added `backend/src/utils/http.js`
  - `asyncHandler(...)` for standardized async route wrapping.
  - `validationError(...)`, `notFound(...)`, `forbidden(...)` helpers for consistent API error responses.
- Added `backend/smoke-api.js`
  - End-to-end backend smoke checks (auth, products, cart, slots, create order, list orders).
  - Handles seeded farmer reverification state gracefully.

### Backend routes updated

- `backend/src/routes/returns.js`
  - Replaced repeated `try/catch` with `asyncHandler`.
  - Replaced repeated JSON error blocks with `validationError`, `notFound`, `forbidden`.
- `backend/src/routes/dashboard.js`
  - Replaced repeated `try/catch` with `asyncHandler`.
- `backend/src/routes/cart.js`
  - Route handlers moved to `asyncHandler`.
  - Common not-found/validation responses now use shared helpers.
- `backend/src/routes/profile.js`
  - Route handlers moved to `asyncHandler`.
  - Common not-found/validation responses now use shared helpers.
- `backend/src/routes/orders.js`
  - Converted all major handlers to `asyncHandler`.
  - Replaced duplicated inline error payloads with `validationError`, `notFound`, `forbidden`, and `errorResponse` (for custom OTP codes).

## Runtime Stability Fix Included

- `backend/src/lib/prisma.js` now normalizes SQLite `DATABASE_URL` when it starts with `file:./...`.
- This keeps app runtime DB resolution aligned with Prisma CLI behavior and avoids P2021 table-not-found mismatches.

## Validation Done

- Frontend production build: pass.
- Prisma schema validate: pass.
- Backend smoke script: pass (`npm run smoke`).
- Backend smoke checks:
  - `GET /health`: pass
  - `GET /api/v1/orders/slots`: pass
  - `GET /api/v1/returns`: pass

## Next Steps (Pages + Functions)

### 1) Apply hooks/utilities to remaining views

- Status: completed for primary guards + action handlers in:
  - `frontend/js/views/farmer-dashboard.js`
  - `frontend/js/views/orders.js`
  - `frontend/js/views/profile.js`

### 2) Expand backend route standardization

- Status: completed for `orders.js`, `cart.js`, and `profile.js`.
- Backend route standardization pass is now complete.

### 3) Add API/service layer split on frontend

- Status: in progress.
- Introduce page-level service modules:
  - `frontend/js/services/ordersService.js`
  - `frontend/js/services/profileService.js`
- Move formatting and fallback logic out of view files.

### 4) Add lightweight smoke test script

- Status: completed for core backend smoke via `backend/smoke-api.js` + `npm run smoke`.
- Current checks:
  - consumer: login -> cart -> slots -> order list
  - order create flow from cart
- Remaining additions:
  - verified farmer/admin: dashboard stats + return queue
  - delivery: assignment update + OTP verification flow

### 5) Documentation completion

- Add endpoint change log and flow diagrams.
- Add page ownership map for faster maintenance.
- Add "how to add a new page" checklist.
