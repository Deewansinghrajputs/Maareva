# Maareva API

Base path: `/api`. Successful responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": { "code", "message", "details?" } }`.

## Public API

| Method and path | Request | Response |
| --- | --- | --- |
| `GET /products` | Optional `category` slug, `search`, `page`, `limit` query values | `{products,pagination}`. Product prices are `pricePaise` (integer paise per displayed pricing unit); `pricing.type` is `kg`, `packet`, or `pack_200g`. `inventory.tracked` indicates whether finite stock is enforced; `inStock` is derived. |
| `GET /products/:id` | Product MongoDB ID or slug | `{product}` |
| `GET /categories` | — | `{categories}` |
| `GET /settings/public` | — | `{settings:{businessName,tagline,whatsappNumber,deliveryConfigured,deliveryFeePaise}}`. Fee is `null` until configured. |
| `POST /orders` | `{customer:{fullName,mobile,alternateMobile?,address:{houseStreetArea,landmark?,city,state,pincode,completeAddress},notes?},items:[{productId,quantity}]}`; kg quantity is integer grams, packet quantity is packets, `pack_200g` quantity is 200 g packages. Optional `Idempotency-Key` header. | HTTP 201 with `{order,whatsappUrl}`; replay with the same key and payload returns the existing order, while reusing a key for different order data returns `409 IDEMPOTENCY_KEY_REUSED`. The API stores the order before returning the click-to-chat URL. |
| `POST /orders/track` | `{orderId,mobileNumber}` | `{order:{orderId,createdAt,items,totalPaise,status,statusHistory}}`. A mismatch has the same generic not-found response. It never returns contact or address fields. |

The server looks up current product prices, validates stock, and calculates all totals. If no delivery fee has been set in admin settings (including an explicit `0`), order creation responds with `503 DELIVERY_NOT_CONFIGURED`.

## Admin API

Admin authentication uses the `maareva_admin` HttpOnly JWT cookie, scoped to `/api/admin`. Cookie lifetime matches `JWT_EXPIRES_IN`; it is Secure in production and uses the configured SameSite policy. Browser clients must send credentials. There is no recurring public registration.

| Method and path | Request | Response |
| --- | --- | --- |
| `POST /admin/login` | `{email,password}` | `{admin:{id,email}}` and sets cookie |
| `POST /admin/logout` | — | Clears cookie |
| `GET /admin/me` | Cookie | `{admin}` |
| `GET /admin/bootstrap-status` | — | `{enabled}` only when a bootstrap token is configured and no admin exists |
| `POST /admin/bootstrap` | First admin only; `X-Admin-Bootstrap-Token` plus `{name,email,password,confirmPassword}` | `{admin}` and sets the HttpOnly cookie; automatically disabled after initial setup |
| `POST /admin/admins` | Existing admin cookie plus `{name,email,password,confirmPassword}` | Creates an additional admin; recurring public registration is not available |
| `GET /admin/dashboard` | Cookie | `{metrics}` with total/active product counts, all order status counts, genuine sales, and a separate demo count; sales include orders manually marked paid only |
| `GET /admin/products` | Cookie | `{products}` |
| `POST /admin/products` | Cookie, product body below | `{product}` |
| `PUT /admin/products/:id` | Cookie, partial product body | `{product}` |
| `DELETE /admin/products/:id` | Cookie | Soft-deactivates product and returns `{product}` |
| `POST /admin/uploads/product-image` | Cookie, multipart field `image`; JPEG/PNG/WebP, max 5 MB | `{imageUrl}` |
| `GET /admin/categories` | Cookie | `{categories}` |
| `POST /admin/categories` | Cookie, `{name,slug?,description?,sortOrder?}` | `{category}` |
| `PUT /admin/categories/:id` | Cookie, partial category | `{category}` |
| `DELETE /admin/categories/:id` | Cookie | Deletes only when no products reference the category |
| `GET /admin/orders` | Cookie; optional `page,limit,status,search` | `{orders,pagination}` |
| `GET /admin/orders/:id` | Cookie | `{order}` with customer details |
| `PATCH /admin/orders/:id/status` | Cookie, `{status}` | `{order}` and appends status history |
| `PATCH /admin/orders/:id/payment-status` | Cookie, `{paymentStatus}` | `{order}` |
| `GET /admin/settings` | Cookie | `{settings}` |
| `PUT /admin/settings` | Cookie, partial settings | `{settings}` |

Product create/update fields: `{name,slug?,description,descriptionHi,descriptionEn,category,pricePaise,pricing:{type,unitLabel},quantityRules:{minimum,step},imageUrl,active,featured,inventory:{tracked,quantity}}`. Product names remain Hindi. Localized descriptions are optional; the catalog seed only adds the supplied Rajgira atta description in Hindi and English, and preserves any existing non-empty admin-entered localized copy. Prices must be non-negative integer paise. Weight-priced products default to a minimum of 50 g and 50 g increments. Packet and 200 g pack quantities default to whole units. Rules are configurable per product. For tracked inventory, `quantity` is in grams for `kg` pricing, packets for `packet`, or 200 g packages for `pack_200g`. For untracked inventory use `{tracked:false,quantity:null}`. Cancellation restores reserved stock in a MongoDB transaction; cancelled, shipped, or delivered orders cannot be reopened/cancelled again.

## Setup

1. Copy `.env.example` to `.env`, set `MONGODB_URI` and a unique `JWT_SECRET` of at least 32 characters, and set the frontend origin.
2. Install dependencies with `npm install`.
3. Run `npm run seed` to insert the catalog from the project brief. The seed is insert-only, so it preserves later admin edits. Delivery fee remains unconfigured.
4. Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` (at least 12 characters) in the environment, then run `npm run admin:create`. It refuses to create an additional admin.
5. Run `npm run dev` locally or `npm start` in deployment. For the one-time API bootstrap, configure `ADMIN_BOOTSTRAP_TOKEN` with at least 32 cryptographically random characters (32 random bytes encoded as hex is suitable). The server rejects shorter configured tokens. Leave it empty to disable API bootstrap and use `admin:create` from the trusted local environment.

Configure a delivery fee in settings before accepting orders; setting it to zero is an explicit free-delivery configuration. Orders containing tracked inventory require MongoDB transactions for atomic checkout and cancellation; configure a replica set or sharded cluster. Orders with untracked inventory work with standalone MongoDB. Image files are stored on local disk, so production deployments with ephemeral or multi-instance storage should mount persistent shared storage or replace this provider with object storage.

`npm run seed:demo` creates a single synthetic order from a current product and configured delivery fee. It refuses when no delivery fee has been explicitly set. Demo orders are excluded from genuine dashboard counts and sales. The command is not part of normal setup and is not run automatically.

## Local verification

- `npm run verify:local` exercises authentication, protected admin APIs, temporary category/product create/update/deactivation, dashboard metrics, and checkout rejection while the delivery fee is unset. It requires the configured MongoDB URI to be loopback and leaves its temporary catalog records inactive.
- `npm run verify:isolated` runs bootstrap/signup, login/logout, admin creation, product/category APIs, order persistence and tracking, idempotency, sales metrics, and standalone transaction safeguards against a newly named local verification database. It never drops that verification database and refuses non-loopback MongoDB URIs.

