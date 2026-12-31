# Mercart

Mercart is a full stack ecommerce app with a React/Vite storefront and an Express API. Visitors can browse and search products without an account. Account holders can save favourites, manage their bag, place Cash on Delivery orders, and review order details. The Groq-powered shopping assistant recommends products from the live catalog and helps with common shopping questions.

## Live site

- Storefront: [https://mercart-pi.vercel.app](https://mercart-pi.vercel.app)
- API: `GET /ping` on the Render backend URL configured for the Vercel deployment

## Stack

- Frontend: React, Vite, React Router
- Backend: Node.js, Express
- Database: Neon PostgreSQL
- Chat assistant: Groq chat completions
- Hosting: Vercel (frontend) and Render (backend)

## Deploy the backend to Render

Create or update a Render Web Service using the `backend` directory as its root.

- Build command: `npm install`
- Start command: `npm start`
- Environment: `NODE_ENV=production`

Set these environment variables in Render:

| Variable         | Value                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------ |
| `DATABASE_URL`   | Neon PostgreSQL connection string (use the rotated password if an earlier one was exposed) |
| `CLIENT_ORIGIN`  | `https://mercart-pi.vercel.app`                                                            |
| `JWT_SECRET`     | A long, random secret                                                                      |
| `JWT_EXPIRES_IN` | `1d`                                                                                       |
| `GROQ_API_KEY`   | Your Groq API key                                                                          |
| `GROQ_MODEL`     | `openai/gpt-oss-120b`                                                                      |

Render provides `PORT`; leave it unset. The old `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` settings are not used by this PostgreSQL version.

## Deploy the frontend to Vercel

Keep the existing Vercel project and set its Root Directory to `frontend`.

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `BACKEND_URL=https://<your-render-service>.onrender.com`

The Vercel rewrite sends `/api/*` to the Render backend through the storefront origin, so leave `VITE_API_BASE_URL` unset. Set `BACKEND_URL` to the public URL shown for the Render service, then redeploy the frontend. The backend's `CLIENT_ORIGIN` must match the Vercel site URL exactly, without a trailing slash.

## Neon database

Run `backend/schema.sql` in the Neon SQL Editor once to create the tables and sample catalog. It is safe to rerun: it adds missing columns, protects order history from product deletion, and inserts 32 marked sample products by name and category without removing existing products. The original demo products are marked as samples too.

The same schema also adds wishlist sharing, order status history, and product review tables. Customer reviews are accepted only for products in an order marked `Delivered`. To grant the order desk to an existing account, run this in the Neon SQL Editor after replacing the email with that account's email:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-existing-account@example.com';
```

The `/admin` page checks that role against the database on every request. Do not grant the role to an account you do not control.

## Run locally

Create `backend/.env` from `backend/.env.example`, then set `DATABASE_URL`, `JWT_SECRET`, and `GROQ_API_KEY`. Keep `.env` files private and do not commit them.

Start the API:

```sh
cd backend
npm install
npm run dev
```

Start the frontend in another terminal:

```sh
cd frontend
npm install
npm run dev
```

By default, Vite uses `http://localhost:5173` and the backend uses port `5000`. If the API runs on another port, set `VITE_API_PROXY_TARGET` in `frontend/.env.local`; browser requests still use the same-origin `/api` path.

## Notes

- The chatbot uses the Groq key only on the backend. If the key is missing, a local catalog-help fallback is available.
- The store currently supports Cash on Delivery. Return/refund terms and live carrier tracking need store-specific policies and integrations before they can be offered to customers.
