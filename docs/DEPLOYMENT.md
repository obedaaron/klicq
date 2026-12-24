# Klicqq BY MOE 0.01 — deployment notes

## Run locally

Use Node.js 24.15 or newer. Copy `.env.example` to `.env`, set `DATABASE_URL` to the pooled connection string from the Neon dashboard, then run `npm install` and `npm run dev`. The local server listens on `127.0.0.1:4177`. The account API is available at `/api/health`; accounts, login sessions, password reset state, and saved design projects are stored in Neon Postgres. The backend creates its tables and indexes on first startup.

## Configure a host

- Run `npm start` behind a reverse proxy that provides HTTPS.
- Set `HOST=127.0.0.1` when the proxy runs on the same machine; expose only the proxy to the internet.
- Set `KLICQQ_COOKIE_SECURE=true`.
- Set `DATABASE_URL` as a hosting secret. Use the pooled Neon connection string for the app.
- Set `PG_POOL_MAX` to match your host's instance count and Neon plan limits.
- Keep `.env` and all database credentials out of source control.

## Before inviting the public

The current backend provides accounts, server sessions, password reset state, and per-account design project sync. Uploaded media, video sessions, Community posts, follows, and messages remain in browser storage. Real-time calls, email verification, moderation tools, privacy/terms pages, production monitoring, backups, and a security review are still required. Password reset sends a 6-digit code through SMTP; set SMTP_HOST, SMTP_PORT (implicit TLS, normally 465), SMTP_USER, SMTP_PASS, and SMTP_FROM in `.env` when email recovery is needed. Use an email provider app password or SMTP credential, never a personal mailbox password. Keep these values private and restart the server after setting them.


## Progressive web app installation

Serve the app over HTTPS in production (localhost is accepted for local development). The manifest, application icons, and service worker make Klicqq installable from supported desktop and mobile browsers. On iOS, use Safari's Share menu and choose Add to Home Screen. The offline cache contains the static app shell; account and backend actions remain online.
