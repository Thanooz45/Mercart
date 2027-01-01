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

## Deploy to Render and Vercel

The repository includes a Render Blueprint at `render.yaml`. In Render, create a Blueprint Instance from this repository. It creates a Node web service rooted at `backend`, installs from the lockfile, starts with `npm start`, and checks `/ping`. Set the Blueprint's prompted environment values:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `CLIENT_ORIGIN` | Exact Vercel site origin, such as `https://mercart-pi.vercel.app` (no trailing slash) |
| `GROQ_API_KEY` | Your Groq API key; optional if you want the local assistant fallback |

Render generates `JWT_SECRET` and sets production mode and the JWT expiry. Render supplies `PORT`. Keep the database URL and API key in Render's environment settings; do not put them in frontend variables.

For Vercel, import this repository and set the project Root Directory to `frontend`. Use the Vite preset, `npm run build`, and `dist`. Add this environment variable in Vercel for Production (and Preview if you want previews to use the API):

| Variable | Value |
| --- | --- |
| `BACKEND_URL` | The public Render service URL, such as `https://mercart-api.onrender.com` (no trailing slash) |

Redeploy Vercel after setting the variable. Vercel proxies `/api/*` to Render under the storefront origin, which keeps authentication cookies same-origin in the browser. The Render `CLIENT_ORIGIN` setting must exactly match the deployed Vercel origin. `frontend/vercel.json` also sends client-side routes to the Vite entry point so refreshes on routes such as `/products` work.

## Neon database

Run `backend/schema.sql` in the Neon SQL Editor once to create the tables and sample catalog. It is safe to rerun: it adds missing columns, protects order history from product deletion, and inserts 32 marked sample products by name and category without removing existing products. The original demo products are marked as samples too.

The same schema also adds wishlist sharing, order status history, and product review tables. Customer reviews are accepted only for products in an order marked `Delivered`. To grant the order desk to an existing account, run this in the Neon SQL Editor after replacing the email with that account's email:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-existing-account@example.com';
```

The `/admin` page checks that role against the database on every request. Do not grant the role to an account you do not control.

## Run locally

Create `backend/.env` from `backend/.env.example`, then set `DATABASE_URL`, `JWT_SECRET`, and optionally `GROQ_API_KEY`. Keep `.env` files private and do not commit them.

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
