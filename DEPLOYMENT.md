# Production Deployment

The application is split into a Vite/React frontend and an Express/MongoDB backend. The frontend calls the backend through `VITE_API_URL`; the backend requires a MongoDB URI and a JWT secret.

## Local development

1. In `backend`, copy `.env.example` to `.env` and set `MONGO_URI` and a private `JWT_SECRET`.
2. Start the API:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

3. In `frontend`, copy `.env.example` to `.env` and start Vite:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

The default API URL is `http://localhost:5000/api`. The API allows local Vite origins on `localhost:5173` and `127.0.0.1:5173` in development.

## MongoDB Atlas

1. Create an Atlas database user and database, then copy the cluster's SRV connection string into `MONGO_URI`.
2. URL-encode special characters in the database user's password before placing it in the connection string.
3. Configure Atlas Network Access to allow the Render service's outbound IP addresses. Avoid opening access to `0.0.0.0/0` unless it is an intentional, temporary choice.
4. Keep Atlas credentials only in local `.env` files or the Render environment; never put them in frontend variables or source control.

## Backend on Render

The root `render.yaml` defines a web service rooted at `backend`, with `npm ci`, `npm start`, and `/api/health` health checks. Create the service from the repository's Render Blueprint and provide:

- `MONGO_URI`: the Atlas connection string.
- `CLIENT_ORIGIN`: exact frontend origins, including custom domains. Multiple origins can be comma-separated. HTTPS `*.vercel.app` deployments are allowed automatically; `FRONTEND_URL` can also be set for one additional exact origin.

Optionally add `GEMINI_API_KEY` in Render's environment settings to enable Gemini chatbot responses; without it the chatbot uses built-in fallback responses.

Render generates `JWT_SECRET` from the Blueprint. The API listens on Render's `PORT` and binds to `0.0.0.0`. In production, browser origins must be listed in `CLIENT_ORIGIN`; local origins are enabled only outside production.

## Frontend on Vercel

1. Import the repository and set the Vercel project Root Directory to `frontend`.
2. `frontend/vercel.json` configures the Vite build, `dist` output, and SPA route fallback.
3. Add the Vercel environment variable `VITE_API_URL` with the Render service URL including `/api`, for example `https://satark-rahein-api.onrender.com/api`.
4. Redeploy after setting or changing the variable because Vite embeds it at build time.
5. Add any custom frontend domains to the Render service's comma-separated `CLIENT_ORIGIN` or set `FRONTEND_URL`, then redeploy the backend. HTTPS Vercel subdomains are allowed automatically.

Do not put `JWT_SECRET`, Atlas credentials, or the Gemini key in `VITE_*` variables; frontend build variables are public.
