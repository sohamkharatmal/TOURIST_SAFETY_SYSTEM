# SafeVoyage — Smart Tourist Safety System

> A connected, full-stack safety platform for tourists and emergency authorities, combining live location sharing, geofencing, risk intelligence, SOS response coordination, secure identity records, journey planning, and incident reporting in one responsive web application.

SafeVoyage is designed as a professional prototype for smart tourism and emergency-response coordination. It provides two role-based experiences that work together:

- **Tourist Portal** — for journey planning, live GPS sharing, safety awareness, SOS activation, identity management, risk assessment, emergency contacts, and E-FIR/incident reporting.
- **Authority Portal** — for monitoring tracked tourists, reviewing SOS alerts, dispatching rescue teams, managing geofences, viewing risk feeds, and responding to incidents.

The interface is mobile-first and also supports tablets and desktop screens.

---

## Contents

- [Core capabilities](#core-capabilities)
- [Technology stack](#technology-stack)
- [Application routes](#application-routes)
- [System architecture](#system-architecture)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [Database setup](#database-setup)
- [Authentication and roles](#authentication-and-roles)
- [Media and document storage](#media-and-document-storage)
- [Testing and quality checks](#testing-and-quality-checks)
- [Production build](#production-build)
- [Offline and map behavior](#offline-and-map-behavior)
- [Troubleshooting](#troubleshooting)
- [Security notes](#security-notes)
- [Future improvements](#future-improvements)
- [License](#license)

---

## Core capabilities

### Tourist safety portal

- Live browser GPS tracking with location-sharing status and accuracy information.
- Prominent SOS action with an audible siren/beep and alert propagation to the Authority Portal.
- Safety zones represented as **safe**, **caution**, **red**, and **restricted** areas.
- AI-assisted risk assessment with safety score, threat level, weather risk, crowd risk, and advisory information.
- Journey planner with start point, destination, planned travel dates, route preview, and safest-route selection.
- Static route-map presentation designed for caching and offline review, including route markers and safety-zone context.
- Tourist profile and identity workflow with medical history, blood group, allergies/health information, date of birth, gender, emergency contacts, profile photo, and mandatory identity proof.
- Unique blockchain-inspired identity record and identity ledger reference.
- E-FIR and incident reporting with text description, location, category, severity, and optional image, video, or audio evidence.
- Emergency contact management and notification history.
- Notification center for safety and response updates.
- Responsive mobile navigation drawer with overlay behavior.

### Authority safety operations

- Authority-only monitoring dashboard protected by role-based access control.
- Live tourist location feed and recent tracked-tourist information.
- SOS alert queue with acknowledgement, rescue dispatch, and resolution actions.
- Rescue dispatch details including response team, estimated arrival time, and notes.
- Interactive monitoring map with pan, zoom, fullscreen support, live markers, and safety-zone overlays where the managed map service is available.
- Same-origin static-map fallback so tracked locations and safety context remain visible when the interactive map cannot load.
- Authority geofence creation and deactivation.
- Recent risk-assessment feed and safety summary metrics.
- Incident review, status updates, and responder progress updates.
- Tourist profile lookup for authorized response workflows.

### Product and design system

SafeVoyage uses a light-first editorial visual system with the following palette:

| Color | Hex | Usage |
|---|---:|---|
| Cream | `#F5F0E6` | Main background and editorial surfaces |
| Sage | `#A9B9A5` | Supporting surfaces and calm safety states |
| Dark green | `#1E3A34` | Brand identity, navigation, and primary text |
| Teal | `#367A6F` | Interactive controls and positive actions |
| Navy | `#243B5A` | Data, analytics, and authority surfaces |
| Coral | `#E07A5F` | Journey and travel highlights |
| Gold | `#C9A24A` | Caution and supporting emphasis |
| Emergency red | `#D64545` | Reserved for SOS and immediate emergency states |

Animations use Framer Motion and respect the user's reduced-motion preference.

---

## Technology stack

### Frontend

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- shadcn/ui and Radix UI primitives
- Framer Motion
- Wouter for client-side routing
- TanStack React Query through tRPC
- Recharts for data visualization
- Lucide React icons

### Backend

- Node.js
- Express 4
- tRPC 11 for typed client/server procedures
- Drizzle ORM
- MySQL or TiDB
- Manus OAuth for authentication and session management
- S3-compatible storage for protected media and identity documents
- Managed map-image and map-service proxy integration
- Built-in Manus APIs for supported AI, storage, data, and notification workflows

### Development and validation

- pnpm
- Vitest
- Testing Library
- TypeScript compiler checks
- Prettier
- esbuild for the production server bundle

---

## Application routes

| Route | Purpose | Access |
|---|---|---|
| `/` | SafeVoyage landing page and role-based entry | Public |
| `/register` | Tourist registration and identity onboarding | Authenticated flow |
| `/tourist` | Tourist safety dashboard | Tourist/user role |
| `/authority` | Authority monitoring and response dashboard | Authority/admin role |
| `/404` | Not-found page | Public |

The server exposes typed tRPC procedures under `/api/trpc`. OAuth callback handling is provided through `/api/oauth/callback`.

---

## System architecture

```text
┌──────────────────────────────────────────────────────────────┐
│                         React Web Client                     │
│  Home · Registration · Tourist Dashboard · Authority Portal  │
└──────────────────────────────┬───────────────────────────────┘
                               │ typed tRPC requests
                               ▼
┌──────────────────────────────────────────────────────────────┐
│                    Express + tRPC Server                    │
│  Auth · Safety · GPS · SOS · Risk · Journeys · Incidents    │
│  Geofences · Notifications · Identity · Authority controls  │
└───────────────┬──────────────────┬───────────────────────────┘
                │                  │
                ▼                  ▼
┌────────────────────────┐   ┌────────────────────────────────┐
│ MySQL / TiDB + Drizzle │   │ External and managed services  │
│ Users, profiles, GPS,  │   │ OAuth · Maps · AI · S3 storage │
│ alerts, journeys, FIRs │   │ Notifications · weather data   │
└────────────────────────┘   └────────────────────────────────┘
```

### Backend procedure groups

The main application router includes typed namespaces for:

- `auth` — current session and logout.
- `session` — role-based destination selection.
- `tourist` — registration, identity, profile, contacts, GPS, SOS, risk, weather, journeys, incidents, and notifications.
- `authority` — summaries, SOS queue, rescue dispatch, tracked tourists, risk feed, geofences, incident response, and authorized profile lookup.

---

## Project structure

```text
.
├── client/
│   ├── index.html
│   └── src/
│       ├── components/        # Shared layout, maps, dialogs, and UI primitives
│       ├── contexts/          # Theme and application contexts
│       ├── hooks/             # Reusable React hooks
│       ├── lib/               # tRPC client and utilities
│       ├── pages/             # Home, registration, Tourist, Authority, and 404 pages
│       ├── App.tsx            # Routes and application providers
│       ├── index.css          # Global design tokens and visual system
│       └── main.tsx           # Frontend entry point
├── drizzle/
│   ├── schema.ts             # MySQL/TiDB schema
│   ├── relations.ts          # Drizzle relations
│   └── *.sql                 # Generated database migrations
├── server/
│   ├── _core/                # Express, OAuth, tRPC, storage, maps, and runtime plumbing
│   ├── db.ts                 # Database queries and persistence helpers
│   ├── routers.ts            # Main typed tRPC application router
│   ├── routeSafety.ts         # Safer-route selection logic
│   ├── sosEmail.ts            # SOS email integration helpers
│   └── *.test.ts              # Backend tests
├── shared/                   # Shared constants, types, and error definitions
├── docs/                     # Design, validation, deployment, and feature notes
├── package.json              # Scripts and dependencies
├── pnpm-lock.yaml            # Locked dependency versions
├── drizzle.config.ts         # Drizzle configuration
├── vite.config.ts            # Vite configuration
├── tsconfig.json             # TypeScript configuration
└── .gitignore                # Ignored dependencies, builds, logs, and secrets
```

---

## Prerequisites

Install the following before running the application:

1. **Node.js 20 or newer** — Node.js 22 LTS is recommended.
2. **pnpm 10** — the repository declares pnpm as its package manager.
3. **MySQL 8+, TiDB, or another compatible MySQL database**.
4. A configured **Manus OAuth application** for real sign-in flows.
5. Access to the required managed APIs if you want AI, maps, storage, notifications, or SOS email integrations to work fully.

Check your installed versions:

```bash
node --version
pnpm --version
```

If pnpm is not installed:

```bash
corepack enable
corepack prepare pnpm@10 --activate
```

---

## Run locally

### 1. Clone the repository

```bash
git clone <YOUR_PRIVATE_GITHUB_REPOSITORY_URL>
cd tourist-safety-system
```

If the repository has a different name, replace the directory in the `cd` command with your local folder name.

### 2. Install dependencies

```bash
pnpm install
```

### 3. Create your local environment file

Create a file named `.env` in the project root:

```bash
touch .env
```

Open `.env` and add the variables shown in the [Environment variables](#environment-variables) section below. Keep the file local; it is ignored by Git.

Never commit `.env` or any file containing real credentials.

### 4. Configure the database

Set `DATABASE_URL` in `.env`, then generate and apply the Drizzle migrations:

```bash
pnpm db:push
```

### 5. Start the development server

```bash
pnpm dev
```

Open the URL printed in the terminal. The default URL is:

```text
http://localhost:3000
```

The development server runs Express and Vite together. It also watches server and client files and reloads changes automatically.

### 6. Open the main application routes

```text
http://localhost:3000/
http://localhost:3000/register
http://localhost:3000/tourist
http://localhost:3000/authority
```

Protected pages redirect or display the authentication state when no valid session is present. To test the complete role-based experience, sign in through the configured OAuth provider with a Tourist/user account or an Authority/admin account.

---

## Environment variables

The exact values depend on the environment where you run SafeVoyage. A typical local `.env` file looks like this:

```dotenv
# Runtime
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=mysql://DATABASE_USER:DATABASE_PASSWORD@127.0.0.1:3306/safevoyage

# Session and Manus OAuth
JWT_SECRET=replace-with-a-long-random-secret
VITE_APP_ID=your-manus-oauth-app-id
OAUTH_SERVER_URL=https://api.manus.im
OWNER_OPEN_ID=your-owner-open-id

# Built-in Manus services used by server-side integrations
BUILT_IN_FORGE_API_URL=your-built-in-forge-api-url
BUILT_IN_FORGE_API_KEY=your-built-in-forge-api-key

# Optional SOS email integration
RESEND_API_KEY=your-resend-api-key
RESEND_FROM_EMAIL=verified-sender@example.com
```

### Variable reference

| Variable | Required for | Description |
|---|---|---|
| `DATABASE_URL` | Database and persistent workflows | MySQL/TiDB connection string |
| `JWT_SECRET` | Sessions | Secret used to sign session cookies |
| `VITE_APP_ID` | OAuth login | Manus OAuth application ID |
| `OAUTH_SERVER_URL` | OAuth login | OAuth server base URL |
| `OWNER_OPEN_ID` | Owner/admin behavior | Open ID used for owner-level role handling |
| `BUILT_IN_FORGE_API_URL` | Managed integrations | Base URL for built-in Manus APIs |
| `BUILT_IN_FORGE_API_KEY` | Managed integrations | Server-side bearer key for built-in APIs |
| `PORT` | Local/production server | Preferred HTTP port; defaults to `3000` |
| `NODE_ENV` | Runtime mode | Use `development` locally and `production` for the built server |
| `RESEND_API_KEY` | Optional SOS email | API key for the email provider |
| `RESEND_FROM_EMAIL` | Optional SOS email | Verified sender address |

Some browser-facing integrations may also require project-specific public variables supplied by the deployment platform. Do not copy production secrets into frontend code.

---

## Database setup

The project uses Drizzle ORM with a MySQL-compatible database.

### Create a local database

For a local MySQL server, create the database once:

```sql
CREATE DATABASE safevoyage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then set a matching connection string:

```dotenv
DATABASE_URL=mysql://root:YOUR_PASSWORD@127.0.0.1:3306/safevoyage
```

### Apply schema migrations

```bash
pnpm db:push
```

The `db:push` script runs:

```bash
 drizzle-kit generate && drizzle-kit migrate
```

### Database domains

The schema includes tables for users, tourist profiles, identity documents, identity ledger records, emergency contacts, geofences, GPS locations, geofence events, journeys, SOS alerts, rescue dispatches, risk assessments, incident reports, evidence, response updates, and application notifications.

When changing the schema:

1. Update `drizzle/schema.ts`.
2. Generate a migration with `pnpm drizzle-kit generate`.
3. Review the generated SQL.
4. Apply it with `pnpm drizzle-kit migrate`.
5. Update database helpers and typed tRPC procedures.
6. Add or update tests.

---

## Authentication and roles

SafeVoyage uses Manus OAuth rather than storing passwords in the application database.

The authentication flow is:

1. The user starts sign-in from the landing page.
2. Manus OAuth authenticates the user.
3. The OAuth callback at `/api/oauth/callback` creates or updates the user record.
4. A secure session cookie is issued.
5. The server exposes the authenticated user through the tRPC context.
6. The session destination procedure routes the user to the appropriate portal.

The database uses two primary roles:

- `user` — Tourist Portal access.
- `admin` — Authority Portal access.

Authority procedures are protected by server-side role checks. Do not rely only on hiding frontend buttons for access control.

---

## Media and document storage

Identity documents, profile photos, and incident evidence should be stored through the configured S3-compatible storage integration. The database stores protected references and metadata rather than large binary file contents.

Supported incident evidence includes:

- Images
- Video
- Audio

For local development, make sure the storage integration is configured before testing uploads. If storage credentials are not available, the rest of the application can still be developed and tested, but upload workflows may not complete successfully.

Do not place large media files in `client/public` or commit them to Git. For project-managed assets, use the storage workflow required by your deployment environment.

---

## Testing and quality checks

Run the complete automated test suite:

```bash
pnpm test
```

Run TypeScript validation:

```bash
pnpm check
```

Format the repository with Prettier:

```bash
pnpm format
```

Recommended pre-commit verification:

```bash
pnpm check && pnpm test && pnpm build
```

The test suite covers authentication behavior, registration, safety workflows, route safety, SOS handling, incidents, map behavior, accessibility, motion policy, and visual-system regressions.

---

## Production build

Build the frontend and bundle the server:

```bash
pnpm build
```

Start the production bundle:

```bash
NODE_ENV=production pnpm start
```

The production server serves the built frontend and API from the same process. It uses `PORT` if provided; otherwise it prefers port `3000` and searches for an available nearby port if necessary.

For a production deployment, configure all secrets through the hosting provider's environment-variable manager rather than committing them to the repository.

---

## Offline and map behavior

SafeVoyage is designed for graceful degradation rather than claiming that every network-dependent operation works without connectivity.

- Tourist route previews use static map images and route metadata that can be cached for offline review.
- The Tourist Portal can retain the last available route and map context in browser storage/cache mechanisms.
- Browser GPS may continue to provide a device location while the device has location permission and the operating system can obtain a signal, but synchronizing that location with the Authority Portal requires network connectivity.
- SOS delivery, authority updates, AI risk requests, weather retrieval, OAuth, and server persistence require a connection unless a future native/offline queue is added.
- The Authority Portal prefers the interactive monitoring map and has a same-origin static-image fallback for map-service failures.

For reliable GPS behavior, serve the application through HTTPS in deployed environments and grant the browser location permission.

---

## Troubleshooting

### `DATABASE_URL is required to run drizzle commands`

Create `.env` in the repository root and set a valid MySQL/TiDB connection string before running migration commands:

```dotenv
DATABASE_URL=mysql://user:password@127.0.0.1:3306/safevoyage
```

### The application starts but login does not work

Confirm that `VITE_APP_ID`, `OAUTH_SERVER_URL`, `JWT_SECRET`, and the OAuth callback configuration are valid. OAuth callback URLs must match the URL configured for your local or deployed application.

### Port 3000 is already in use

The server searches for an available port near the preferred port. You can choose another preferred port:

```bash
PORT=3001 pnpm dev
```

Then open `http://localhost:3001`.

### The Authority Portal is not available for a user account

Authority procedures require the `admin` role. Use a configured admin account or update the role through a secure administrative database workflow. Never expose role-updating functionality to unauthenticated clients.

### Maps are blank or show a fallback state

Check the managed map integration, API configuration, browser console, and network connectivity. Tourist route maps are intentionally static. The Authority map can fall back to a static same-origin image when the interactive provider is unavailable.

### Uploads fail

Check the S3-compatible storage configuration, file size, MIME type, and server logs. Do not store file bytes directly in MySQL.

### SOS email is not sent

Verify `RESEND_API_KEY` and `RESEND_FROM_EMAIL`, make sure the sender is verified with the email provider, and inspect the server logs. The in-app SOS and authority alert workflow should be tested independently from email delivery.

### Changes are not reflected in the browser

Stop and restart the development server if necessary:

```bash
pnpm dev
```

Also confirm that the browser is using the correct local port and that no stale service worker or cached build is serving an older version.

---

## Security notes

- Never commit `.env`, OAuth credentials, database passwords, API keys, or S3 credentials.
- Keep identity documents and incident evidence in protected storage.
- Enforce authorization on the server using protected and admin procedures.
- Treat GPS coordinates, medical history, identity proofs, and emergency contacts as sensitive personal data.
- Use HTTPS in production, especially for browser geolocation and authenticated sessions.
- Rotate compromised credentials immediately.
- Use realistic test data when sharing screenshots, demos, or public repositories.
- SOS is a software workflow and should not be represented as a replacement for local emergency services or official dispatch infrastructure.

---

## Future improvements

Potential next iterations include:

- Authority-side analytics and historical safety-trend visualizations.
- Coral journey milestones and richer travel-progress tracking.
- A shared legend for zone, route, and safety states.
- Identity-document expiry reminders.
- Expanded offline queues for delayed GPS, incident, and SOS synchronization.
- Native push notifications and SMS escalation through a production communications provider.
- Formal audit logging, encryption-at-rest policies, retention controls, and organization-level access management.

---

## License

This project is released under the **MIT License**. See `package.json` for the repository license declaration.

---

## Maintainer note

SafeVoyage is a smart-tourism safety prototype intended for demonstration, academic, hackathon, and product-development use. Before production deployment, complete a security review, privacy review, emergency-response integration review, accessibility audit, load test, and compliance assessment for the target region.

