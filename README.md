# WastePro AI — Waste Today, Wealth Tomorrow

React / Express / tRPC / Drizzle application for waste-to-value estimation and analytics.

## Run in VS Code

1. Install Node.js 20 or newer and enable pnpm (`corepack enable`).
2. Open this project folder in VS Code.
3. In the integrated terminal, run `pnpm install` once, then `pnpm dev`.
4. Open `http://localhost:3000` in your browser. Use the **Sign in** link. In development, the login page offers **Start local demo session**. Enter a name and valid email; no password or OAuth setup is needed.

The local demo session is intentionally labeled, stored only in the current browser tab, and is not secure authentication. It does not create a server identity and must not be used for real accounts or protected data. Hosted sign-in continues to use Manus OAuth.

## Local database (optional)

Copy `.env.example` to `.env` and provide a MySQL-compatible `DATABASE_URL` to enable shared prediction history and contact submissions. Without a database, prediction calculations still work and the UI uses browser-session fallback for estimates; server-persisted history and contact storage require the database. Keep `.env` private and never commit credentials.

## Hosted login

The hosted Manus runtime supplies project OAuth configuration. For another deployment, do not add hard-coded OAuth secrets: configure a real OAuth provider, callback URL, secure session secret/cookies, and database-backed user storage on the server before enabling production authentication.

## Commands

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm check`: TypeScript check.
- `pnpm test`: application tests.
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.

Platform configuration is handled by the Manus runtime. Private keys stay server-side; `server/_core/publicConfig.ts` exposes only named public values.
