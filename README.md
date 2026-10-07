# Dr. Dipti — Clinic Dashboard

Next.js 14 (App Router) dashboard for doctors and staff: patients, appointments, treatments, billing, clinics and the **Leads module** (leads list and kanban, pipelines, custom fields, form builder with public form pages, lead integrations, imports, add-ons). The API lives in `../../server`.

## Setup

```bash
cp .env.example .env.local   # set API_URL (see below)
npm install
npm run dev                  # http://localhost:3000
```

| Variable | Purpose |
|---|---|
| `API_URL` | API base including `/v1`, e.g. `http://localhost:3001/v1`. Used by the login/refresh route handlers and the `/api/v1` proxy. **Read at build time** for the proxy, so set it before `next build`. |
| `NEXT_PUBLIC_API_URL` | Fallback when `API_URL` isn't set (kept for compatibility). |
| `NEXT_PUBLIC_IMAGE_DOMAIN` | Origin serving uploaded files, e.g. `http://localhost:3001`. |

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint (Next config) |
| `npm test` | Vitest unit tests (jsdom) |

## How it talks to the API

* The browser only calls the dashboard's own origin. `/api/v1/*` is rewritten to `API_URL`, so session cookies are first-party.
* `POST /api/login`, `/api/refresh-token` and `/api/logout` (route handlers in `src/app/api`) exchange credentials for httpOnly cookies; tokens never reach JavaScript.
* `src/utils/http.js` retries once after refreshing the session on a 401 and sends the user to the login page if that fails.
* `src/middleware.js` redirects signed-out visitors to the login page, except public paths (`src/data/public-routes.js`: the login pages and the hosted lead forms under `/f/<slug>`).
* Sidebar entries and which roles see them are in `src/data/routes.js`. `useMyAccess()` (`GET /v1/roles/mine`) gives the signed-in user's permissions so screens can hide actions they can't use; the API still enforces every permission.
* The header bell polls unread notifications (follow-up reminders) every minute.

## Layout

```
src/
  app/          routes (pages); app/api holds the session route handlers
  components/   shared UI (shadcn/ui in components/ui) and layout
  features/     feature components: leads, pipelines, custom-fields, forms,
                integrations, lead-imports, jobs, treatments, ...
  hooks/        TanStack Query hooks (use-leads-module.jsx for the Leads module)
  services/     API calls, one file per area
  providers/    React context providers (query client, auth, clinic, examination)
  schemas/      zod form schemas
  lib/, utils/, data/, config/
```

## Leads module screens

| Path | Screen |
|---|---|
| `/leads` | List and kanban (drag cards between stages), filters, search, bulk actions, CSV export |
| `/leads/[id]` | Lead detail: stage/owner, contact, custom fields, timeline, notes and follow-ups, convert to patient |
| `/pipelines` | Pipelines and stages (order, colour, probability, type, required fields, team) |
| `/custom-fields` | Custom fields |
| `/forms`, `/forms/create`, `/forms/[id]` | Form builder, share link and embed code, submissions |
| `/f/[slug]` | Public form (no login) |
| `/settings/integrations` | Facebook Lead Ads, custom webhook, Google Ads lead forms; per-integration settings and event log |
| `/settings/lead-imports` | CSV/XLSX/Google Sheet import wizard and history (Google add-on) |
| `/settings/add-ons` | Switch the Google leads add-on on per practice or clinic |
| `/settings/roles` | Roles & permissions: built-in roles, practice roles, team role assignment |
| `/settings/jobs` | Failed background jobs with retry |

Setup of each integration is described in the server's [`docs/leads-module.md`](../../server/docs/leads-module.md).
