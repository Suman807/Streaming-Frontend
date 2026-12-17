# Streamly frontend

React, TypeScript, Vite, and Tailwind frontend for the [streaming backend](https://github.com/Suman807/streaming).

## Run locally

Start the Spring Boot backend with the dev profile on port 8081, then run:

```powershell
npm install
npm run dev
```

Vite listens on http://localhost:5174 and proxies `/backend/*` to the URL in `BACKEND_URL` (default `http://localhost:8080`). Copy `.env.example` to `.env` and set `BACKEND_URL=http://localhost:8081`.

The backend dev profile uses a host-only refresh cookie for local development. For HTTP, use `JWT_COOKIE_SECURE=false`. In production, use HTTPS and a Secure cookie.

### Local HTTPS

Install [mkcert](https://github.com/FiloSottile/mkcert#windows), then run these commands from the frontend directory:

```powershell
New-Item -ItemType Directory -Path .certs -Force
$env:TRUST_STORES = 'system'
mkcert -install
mkcert -cert-file .certs/localhost.pem -key-file .certs/localhost-key.pem localhost
```

Set `DEV_HTTPS=true` in `.env.local`. Keep `VITE_API_BASE_URL=/backend` and `BACKEND_URL=http://localhost:8081`. Restart Vite with `npm run dev` and open https://localhost:5174.

For sign-in and session refresh over HTTPS, start Spring Boot from the backend directory with the HTTPS frontend origin and a Secure refresh cookie:

```powershell
.gradlew.bat bootRun --args='--spring.profiles.active=dev --frontend.url=https://localhost:5174 --jwt.CookieSecure=true'
```

Keep `JWT_COOKIE_DOMAIN` empty in the backend dev environment so the refresh cookie stays host-only.

## Features

- Registration at `/register` and sign-in at `/signin`. Sign-in asks the user to accept the essential HttpOnly refresh cookie before sending credentials.
- Access tokens stay in memory. On reload or expiry, the frontend calls `POST /refresh` with the cookie. Concurrent API requests share one refresh attempt; failed 401 requests retry once after renewal.
- The signed-in app calls DELETE /refresh every 30 minutes and before sign-out. Spring Boot queues cleanup of that account’s expired or revoked refresh tokens. Sign-out continues if cleanup fails or times out.
- Role-based dashboards: `/user` shows the signed-in user's videos, upload, playback, deletion, and account settings; `/admin` shows all users and videos and supports admin deletion actions.
- Account settings support username and password changes, account deletion, and withdrawal of cookie consent.
- Video playback uses the Cloudinary `secureUrl` returned in each video record.

## Commands

```powershell
npm run build
npm run lint
```

When deployed separately from Spring Boot, set `VITE_API_BASE_URL` to the backend origin and configure credentialed CORS for that frontend origin. The browser must be able to send the refresh cookie on `/login`, `/refresh`, and `/logout`.
