# Maareva

MERN storefront and admin panel for माँ रेखा अचार एवं पापड़. The customer site is a React/Vite app; the Express API owns product prices, stock checks, delivery settings, order totals, and order tracking.

## Requirements

- Node.js 20 or newer and npm
- A reachable MongoDB replica set (for example, MongoDB Atlas or a local replica set). Cancellation restores stock in a MongoDB transaction.

## Run locally

1. Configure the backend:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   Set `MONGODB_URI`, a unique `JWT_SECRET` with at least 32 characters, and `FRONTEND_ORIGIN=http://localhost:5173` in `backend/.env`. Keep this file private; it contains deployment secrets.

2. Install backend dependencies, seed the catalog, and create the first admin account:

   ```powershell
   cd backend
   npm.cmd install
   npm.cmd run seed
   # Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in backend/.env first.
   npm.cmd run admin:create
   npm.cmd run dev
   ```

   The catalog seed is insert-only: it adds the 3 categories and 16 products from the project brief without overwriting later admin edits. It leaves the delivery fee unset.

3. In another terminal, start the frontend:

   ```powershell
   cd frontend
   npm.cmd install
   npm.cmd run dev
   ```

   Open the Vite URL shown in the terminal. The admin sign-in page is `/admin/login`.

## Store setup

- Sign in with the admin account created above.
- Set the delivery fee and confirm the WhatsApp number in **Store Settings**. Orders remain disabled until a delivery fee is explicitly configured; setting it to zero is an explicit free-delivery choice.
- Add product images and configure tracked stock from the Products section. Product imagery is optional until authentic business photos are available.
- No payment provider is configured. Orders start with payment status `pending`; dashboard sales include only orders an admin marks `paid`.

## Configuration

Backend variables are documented in [`backend/.env.example`](backend/.env.example). Create `backend/.env` locally and never commit populated credentials. Admin creation refuses to create a second admin account.

Frontend API requests use `/api`; Vite proxies `/api` and `/uploads` to the backend during local development. In production, serve the frontend and API behind a same-origin reverse proxy (or configure the API origin and image hosting together). Product uploads are stored on local disk under `backend/uploads`, so persistent shared storage or object storage is required for ephemeral or multi-instance deployments.

## API

See the [API contract and endpoint reference](backend/docs/API.md).

## Source material

The specified poster path, `docs/reference/maa-reva-catalog.jpg`, was not present when this project was implemented. The initial catalog and brand details therefore come from the user's written brief only. See [`docs/IMPLEMENTATION_NOTES.md`](docs/IMPLEMENTATION_NOTES.md) for the resulting assumptions and remaining business setup.
