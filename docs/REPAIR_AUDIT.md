# Maareva repair audit

Audit date: 2026-12-08

## Confirmed findings and planned fixes

| Finding | Evidence | Planned fix |
|---|---|---|
| Admin authentication has no signup flow, and the configured local database had no admin document. | `POST /api/admin/login`, logout and `/me` exist; there is no signup route. Direct local Mongo inspection returned `adminExists: false`. Environment readiness was checked without displaying credentials. | Add a first-admin-only bootstrap flow with name, email, password and confirmation. Disable bootstrap after the first account. Limit later account creation to authenticated admins. Create the intended first account through the configured secure setup process. |
| The API was not running when first checked, which made the site appear disconnected. | Before startup, port 5000 did not respond. Starting `npm run dev` connected to MongoDB and listened on port 5000. `/api/health` and `/api/products` then returned HTTP 200; products came from MongoDB (16 products, 3 categories). | Keep startup connection failure visible; fix API-side setup/runtime issues found during audit. Run the app and verify persistence through the API/database. |
| The local MongoDB deployment is standalone, so Mongo transactions are unavailable. | MongoDB `hello` reports no replica set. Checkout/cancellation paths that call `withTransaction()` cannot complete on this local service. | Keep inventory reservation/restoration atomic and explain the replica-set requirement; fail clearly rather than pretend a standalone server supports transactions or leave stock partially updated. |
| Frontend dev-server startup is blocked by the current sandbox's access to a parent directory. | Vite startup failed while esbuild attempted to read `../..`; no frontend server came up on port 5173. | Retry verification with an approved workspace execution context if available. Do not mask this as an application success. |
| The documented backend setup refers to a missing `backend/.env.example`. | File inventory confirms it is absent, while README instructions refer to it. | Add a safe example with variable names and placeholders only. |
| Seeded products use prompt catalog names/prices, but have no descriptions or image URLs and inventory tracking is disabled. | Mongo returned 16 products; seed script initializes empty image/description and untracked stock. The supplied poster at `docs/reference/maa-reva-catalog.jpg` is missing. | Keep the authoritative catalog and prices; avoid invented stock/claims or fake product photos. Add only clearly identified demo order records if local settings permit; distinguish them and exclude them from genuine sales metrics. |
| Checkout is intentionally unavailable until delivery charges are set. | Order creation rejects if `StoreSettings.deliveryFeePaise` is null. | Preserve this guard; do not invent a delivery fee. Configure only if the business owner provides one. |
| Demo orders cannot be safely priced while delivery charges are unset. | The local `main` settings record exists but has no integer delivery fee. | Add an idempotent demo-order seed that checks a configured fee and tags records as demo; do not run it while the fee is unset. Exclude demo orders from genuine metrics. |
| Customer pages currently have English copy only and no language switch. | No localization package/context or header language toggle exists. | Add persistent English/Hindi customer UI localization without reloading or resetting the cart/page. Keep admin UI English. |

## Runtime checks performed

- Local MongoDB URI classification: loopback/local; credentials were not printed.
- MongoDB connection succeeded; catalog count was 16 products and 3 categories. No admin account existed at audit time.
- The local MongoDB server is standalone (no replica set); store delivery fees are not configured.
- A later read-only auth check found one active admin whose email matches `ADMIN_EMAIL` and whose bcrypt hash matches `ADMIN_PASSWORD`. The earlier zero-admin observation was superseded; the account was not reset or overwritten.
- Backend started on port 5000. `/api/health` and `/api/products` returned HTTP 200.
- Frontend dev server did not start because of sandbox filesystem access while loading Vite config; frontend runtime verification remains pending.

## Data safety

The current database target was verified as local. No production/remote database writes were performed during this audit. The catalog seed was rerun with insert-only product/category behavior and safe blank-only description localization backfill. Local API verification added uniquely named temporary categories/products and left them inactive. Isolated workflow verification used a newly created local database and did not drop it. No demo orders were added to the application database because the delivery fee is unset. Preserve existing product/order records.
