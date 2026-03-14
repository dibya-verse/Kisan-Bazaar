# KisanBazaar

Farm-to-table marketplace connecting farmers and consumers. Full-stack web application with Express.js backend, **client** (consumer SPA), and **admin** (admin + farmer + delivery) SPA.

## Tech Stack

- **Backend:** Node.js, Express.js, Prisma, SQLite
- **Client:** Vite, Tailwind CSS, vanilla JavaScript (consumer: browse, cart, orders, profile)
- **Admin:** Vite, Tailwind (admin dashboard, farmer dashboard, delivery portal)
- **Auth:** JWT, bcrypt

## Project Structure

- **`client/`** — Consumer SPA (no search/cart in nav for other roles; partners use admin). Routes: `#/`, `#/browse`, `#/cart`, `#/orders`, `#/profile`, `#/login-consumer`, `#/register-consumer`.
- **`admin/`** — Admin, farmer, and delivery in one app. Nav: Login + Signup only (no search bar, delivery selector, or cart). Routes: `#/login-partner`, `#/admin`, `#/farmer`, `#/delivery`.
- **`backend/`** — Express API, Prisma schema, central config. All API endpoint paths are centralized in client and admin `config.js` for easier maintenance.

## Quick Start (Local)

### Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
node prisma/seed.js
npm run dev
```

API: http://localhost:3000. Health: http://localhost:3000/health. API docs: http://localhost:3000/api-docs.

### Client (Consumer)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:8080. Consumer-only: browse, cart, orders, profile. Logged-in farmers/delivery/admins are redirected to the admin app.

### Admin (Admin + Farmer + Delivery)

```bash
cd admin
npm install
npm run dev
```

Open http://localhost:8081. Login / Signup in nav only. After login: Admin → Dashboard; Farmer → Farmer Dashboard; Delivery → Delivery Portal.

## Seed images

Category and product images are stored under `backend/upload/` and served at `/upload/`. Each product has its **own image** (e.g. onion, tomato, mango) so listings look proper, not generic. From repo root:

```bash
node backend/scripts/download-seed-images.js
```

This downloads category banners to `upload/categories/` and one image per product to `upload/products/{category}-{index}.jpg`. Then run the seed (from the backend directory) so the DB uses these local paths:

```bash
cd backend && node prisma/seed.js
```

You can run the download script after seed as well; seed always points products to `/upload/products/{slug}-{index}.jpg`.

## Seed Users

- **Admin:** admin@kisanbazaar.com / password123
- **Farmer:** farmer@kisanbazaar.com / password123
- **Consumer:** consumer@kisanbazaar.com / password123
- **Delivery:** delivery@kisanbazaar.com / password123

Coupon codes: `SAVE10` (10% off), `FLAT50` (₹50 off, min order ₹200).

**Farmer-direct catalog:** Seed creates 6 categories—Vegetables, Fruits, Grains & Pulses, Dairy, Organic & Natural, Herbs & Spices—with **15+ products per category**. All use local image paths (`/upload/`); run `node backend/scripts/download-seed-images.js` before seeding to fetch category and product images.

## Features

- **Order types:** Delivery (address + slot), Store Pickup, POS (in-store). Backend supports `orderType`: `delivery` | `pickup` | `pos`.
- **Delivery assignment:** Assign delivery partner when order is pending, accepted, or dispatched. Workflow: accept → assign → dispatch → deliver (OTP verification).
- **Consumer browse:** Categories from API with real images; no “All” category option.

## Stop ports (free 3000, 8080, 8081)

To kill processes using backend/client/admin ports:

```bash
./scripts/stop-ports.sh
```

Or manually: `lsof -ti:3000 | xargs kill -9` (repeat for 8080, 8081).

## Docker

```bash
docker-compose up --build
```

- **Client:** http://localhost:8080
- **Admin:** http://localhost:8081
- **Backend API:** http://localhost:3000

First run:

```bash
docker-compose exec backend npx prisma migrate deploy
docker-compose exec backend node prisma/seed.js
```

Backend CORS allows origins from `FRONTEND_URLS` (in `.env` or docker-compose). Defaults in dev include `http://localhost:8080`, `http://localhost:8081`, and common Vite ports. Set `FRONTEND_URLS` when using custom origins.

## API Base URL

Client and admin use `VITE_API_URL` (default `/api/v1`). With `npm run dev`, Vite proxies `/api` to the backend. For production, set `VITE_API_URL` to the full API base and allow origins in backend `FRONTEND_URLS`.
