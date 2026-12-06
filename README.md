# Sahulat Frontend — React + Vite + Tailwind CSS (JSX)

Independent React SPA frontend for **Sahulat — One App for Everyday Services**.

## Setup & Local Development

1. Copy `.env.example` to `.env` and configure:
   - `VITE_API_URL=http://localhost:5000/api`
   - `VITE_SOCKET_URL=http://localhost:5000`
   - `VITE_REALTIME_MODE=socket` (local HTTP + Socket.IO) or `polling` (4s visibility-aware Axios sync for Vercel serverless)
   - `VITE_GOOGLE_CLIENT_ID` (optional public OAuth Client ID; `AuthPage` dynamically reads `/api/auth/config` and displays an honest configuration notice if absent)
   - `VITE_PUBLIC_APP_URL` (deployed frontend origin for QR tracking URLs; falls back to `window.location.origin`)
2. Install dependencies and start the Vite dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

## Independent Production Deployment (Vercel)

- **Root Directory**: `frontend`
- **Framework Preset**: Vite (`npm run build` -> `dist`)
- **Environment Variables in Vercel**:
  - `VITE_API_URL=https://<your-sahulat-backend>.vercel.app/api`
  - `VITE_REALTIME_MODE=polling`
  - `VITE_GOOGLE_CLIENT_ID=<your_google_client_id>` (optional)
  - `VITE_PUBLIC_APP_URL=https://<your-sahulat-frontend>.vercel.app`
- Includes `vercel.json` SPA rewrites so all public routes (`/`, `/about`, `/services`, `/contact`, `/faq`, `/auth`, `/forgot-password`, `/reset-password`, `/track/:trackingNumber`) and authenticated workspace routes (`/profile`, `/dashboard`, `/provider/dashboard`, `/admin/dashboard`) resolve directly.
