# KisanBazaar

Farm-to-table marketplace connecting farmers and consumers. Full-stack web application with Express.js backend and Vite + Tailwind frontend.

## Tech Stack

- **Backend:** Node.js, Express.js, Prisma, SQLite
- **Frontend:** Vite, Tailwind CSS, vanilla JavaScript (ES modules)
- **Auth:** JWT, bcrypt

## Quick Start (Local)

### Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

API runs at http://localhost:3000. Health: http://localhost:3000/health. **API docs (Swagger):** http://localhost:3000/api-docs

If you see **Port 3000 in use**, the backend will try 3001, 3002, etc. To free 3000: `lsof -ti:3000 | xargs kill -9` (macOS/Linux).

### Frontend

Using Vite (recommended):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:8080. All views are under hash routes: `#/` (home), `#/login`, `#/browse`, `#/cart`, `#/orders`, `#/farmer`, `#/delivery`, `#/admin`, `#/profile`. Vite proxies `/api` to the backend. To point at another API, set `VITE_API_URL` in `.env` and restart.

Current role routes:

- Consumer: `#/browse`, `#/cart`, `#/orders`, `#/profile`
- Farmer: `#/farmer`, `#/profile`
- Delivery: `#/delivery`, `#/profile`
- Admin: `#/admin`, `#/delivery`, `#/profile`

### Seed Users

- **Farmer:** farmer@kisanbazaar.com / password123
- **Consumer:** consumer@kisanbazaar.com / password123

Coupon codes: `SAVE10` (10% off), `FLAT50` (₹50 off, min order ₹200).

## Docker

```bash
docker-compose up --build
```

- Frontend: http://localhost:8080
- Backend API: http://localhost:3000

On first run, apply migrations and optionally seed the DB:

```bash
docker-compose exec backend npx prisma migrate deploy
docker-compose exec backend node prisma/seed.js
```

For Docker, the frontend is built with Vite; the image uses `VITE_API_URL=http://localhost:3000/api/v1` so the browser can call the backend. Override with build arg if needed: `docker build --build-arg VITE_API_URL=https://api.example.com/api/v1 -t kisanbazaar-frontend .`

## API Base URL

Frontend uses `VITE_API_URL` (default `/api/v1`). With `npm run dev`, Vite proxies `/api` to the backend. For production or static hosting, set `VITE_API_URL` to the full API base. Configure CORS in the backend (`.env` `FRONTEND_URL`) when the frontend is on another origin.

## Project Structure

- `backend/` — Express API, Prisma schema, routes (auth, products, cart, coupons, orders, reviews, messages, dashboard, returns)
- `backend/src/utils/http.js` — shared async route wrapper + standardized API error helpers
- `frontend/` — Single-page app: one `index.html`, hash routing (`#/`, `#/login`, `#/browse`, `#/cart`, `#/orders`, `#/farmer`, `#/delivery`, `#/admin`, `#/profile`), `js/main.js` (router + nav), `js/views/*.js`, `js/api.js`, `js/modal.js`, `css/main.css`
- `frontend/js/hooks/session.js` — shared auth/role guard helper
- `frontend/js/hooks/asyncAction.js` — shared async action + toast error helper
- `docker-compose.yml` — Backend + frontend containers

## Refactor + Next Steps

Engineering refactor summary and page/function roadmap is documented in [docs/REFACTOR_AND_NEXT_STEPS.md](docs/REFACTOR_AND_NEXT_STEPS.md).

## School Project

KisanBazaar is a school project demonstrating full CRUD, JWT auth, cart, orders, coupons, and a clean frontend/backend split with Docker.
