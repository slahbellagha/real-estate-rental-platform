# Ben Younes Immobilier

A real-estate rental platform for Tunisia. Clients search and book properties, owners publish and manage their listings, and administrators moderate the catalogue.

| Role | What they can do |
| --- | --- |
| **Client** | Search listings (or ask the chat assistant), view details and market insights, request reservations, cancel them, follow payments |
| **Owner** | Publish, edit and delete listings, confirm or decline booking requests, record payments, track revenue |
| **Admin** | Approve / decline listings, manage users, view every reservation and payment on the platform |

## Tech stack

- **Frontend** - React 19, React Router 7, Vite 8, lucide-react icons, plain CSS with design tokens (light and dark themes)
- **Backend** — Node.js, Express 4, Supabase JS client
- **Database & auth** — Supabase (PostgreSQL + Supabase Auth)

## Project structure

```
.
├── backend/                 Express REST API
│   ├── .env.example         Environment variables template
│   └── src/
│       ├── server.js        Starts the HTTP server
│       ├── app.js           Express app: middleware + routes
│       ├── config/          Environment loading, Supabase clients
│       ├── middleware/      Authentication, error handling, logging
│       ├── routes/          One router per resource (auth, properties, …)
│       ├── services/        Business logic (Client, Locateur, Admin, BienImmobilier, …)
│       └── utils/           Validation, mappers, HTTP helpers
├── frontend/                React single-page app
│   ├── index.html
│   ├── vite.config.js       Dev server + /api proxy to the backend
│   └── src/
│       ├── main.jsx         Entry point
│       ├── App.jsx          Routes
│       ├── api/             HTTP client and endpoint definitions
│       ├── components/      Reusable UI (layout, cards, forms, chat assistant…)
│       ├── context/         Authentication state
│       ├── hooks/           Data-loading hook
│       ├── pages/           One file per screen
│       ├── styles/          Design tokens, base, layout, components, pages
│       └── utils/           Formatting and search-query parsing
├── supabase/
│   ├── schema.sql           Tables, constraints, indexes, RLS
│   └── seed.sql             Optional demo listings
└── package.json             Scripts to install and run everything
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 20.19 or newer
- A [Supabase](https://supabase.com/) project

### 1. Create the database

In the Supabase dashboard open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and run it.
Optionally run [`supabase/seed.sql`](supabase/seed.sql) to add demo listings.

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
```

Fill in the values from **Project Settings → API**:

| Variable | Description |
| --- | --- |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_KEY` | Publishable / anon key (used to sign users in) |
| `SUPABASE_SERVICE_KEY` | Secret / service-role key — **server only, never commit it or use it in the frontend** |
| `PORT` | API port (default `5000`) |
| `CORS_ORIGIN` | Allowed browser origins (default: the Vite dev and preview servers) |

### 3. Install and run

```bash
npm install
npm run dev
```

`npm install` at the root also installs the `backend` and `frontend` packages. `npm run dev` starts both:

- Web app — http://localhost:5173
- API — http://localhost:5000/api

### 4. Create an administrator

Register normally through the app, then promote the account in the Supabase SQL editor:

```sql
update public.utilisateur set type = 'admin' where email = 'you@example.com';
```

Administrators can sign in from either portal on the login page.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API and the web app with live reload |
| `npm run dev:backend` / `npm run dev:frontend` | Run one side only |
| `npm run build` | Production build of the frontend into `frontend/dist` |
| `npm start` | Run the API in production mode |

## API reference

All endpoints are prefixed with `/api`. Authenticated requests send `Authorization: Bearer <access_token>`.
Errors always have the shape `{ "error": "Message", "code": "OPTIONAL_CODE" }`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public | Create a client or owner account |
| POST | `/auth/login` | Public | Sign in, returns the user and session tokens |
| POST | `/auth/refresh` | Public | Exchange a refresh token for a new session |
| POST | `/auth/logout` | Signed in | Revoke the current session |
| GET | `/auth/me` | Signed in | Current user |
| GET | `/properties` | Public | Search approved listings (`location`, `type`, `rooms`, `maxPrice`) |
| GET | `/properties/:id` | Public | Listing detail with market insights |
| POST | `/properties` | Owner, Admin | Create a listing (starts as `pending`) |
| PATCH | `/properties/:id` | Owner of the listing, Admin | Update a listing (owner edits go back to review) |
| DELETE | `/properties/:id` | Owner of the listing, Admin | Delete a listing |
| GET | `/reservations` | Signed in | Client: own bookings · Owner: bookings on their listings · Admin: all |
| POST | `/reservations` | Client | Request a reservation (price computed server-side) |
| PATCH | `/reservations/:id` | Signed in | Client: cancel · Owner/Admin: confirm, cancel, set payment status |
| GET | `/owner/properties` | Owner | Own listings with their review status |
| GET | `/owner/payments` | Owner | Payments on own listings |
| GET | `/admin/stats` | Admin | Platform counters |
| GET | `/admin/users` | Admin | All users |
| DELETE | `/admin/users/:id` | Admin | Delete a user and their data |
| GET | `/admin/properties` | Admin | All listings, filterable by `status` |
| PATCH | `/admin/properties/:id/status` | Admin | Approve, decline or reset a listing |
| GET | `/admin/reservations` | Admin | All reservations |
| GET | `/admin/payments` | Admin | All active reservations with payment status |

## Security notes

- The frontend never talks to Supabase directly and holds no keys; every request goes through the API.
- The API uses the service-role key and enforces permissions itself: roles are read from the `utilisateur` table (never from user-editable metadata), and self-registration can only create client or owner accounts.
- Row Level Security is enabled on every table, so the public anon key can only read approved listings.

## Deployment

In production the API also serves the built web app, so the whole project runs
as **one service** on a single URL — no CORS setup and no second deployment.

Try it locally first:

```bash
npm run build
npm start
```

Then open http://localhost:5000 — the site and the API are both there.

### Render (free)

1. Sign in at [render.com](https://render.com) with GitHub and give it access to this repository.
2. **New → Blueprint**, pick this repository. Render reads [`render.yaml`](render.yaml).
3. When prompted, paste `SUPABASE_URL`, `SUPABASE_KEY` and `SUPABASE_SERVICE_KEY`.
   They are marked `sync: false`, so they live in Render, never in the repository.
4. Deploy. The site appears at `https://<service-name>.onrender.com`.

Free instances sleep after about 15 minutes of inactivity, so the first request
after a pause takes roughly 30–60 seconds. Render pings `/api/health` to check
the service is alive.

### DigitalOcean App Platform

Worth using if you have the GitHub Student Pack credit, because the app never
sleeps. Create an App from the repository and set:

| Setting | Value |
| --- | --- |
| Build command | `npm install --include=dev && npm run build` |
| Run command | `npm start` |
| HTTP port | `5000` |
| Environment variables | the three `SUPABASE_*` values |

### Before going live

- **Rotate the Supabase secret key** — earlier versions of this repository
  contained it, and history keeps old commits.
- Free Supabase projects pause after about a week without traffic. If the live
  site reports that it cannot reach the server, restore the project from the
  Supabase dashboard.
