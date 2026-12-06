# Deploying SafeVoyage on Render

## Important scope

SafeVoyage is already live on Manus at <https://safetravel-8kwqbppc.manus.space>. You cannot transfer that `manus.space` address itself to Render. To use Render, export the **source code** to a Git repository, deploy a new Render Web Service, and use its `onrender.com` address or a domain that you own.

> **Compatibility notice:** the current project is a full-stack React, Express, tRPC, and MySQL/TiDB application. It uses Manus-managed OAuth, built-in AI, map proxying, owner notifications, and storage services. These platform-managed integrations will not automatically operate from Render. Do not copy internal Manus credentials to Render; replace the integrations before treating the new service as production-ready.

## What transfers and what needs replacement

| Area | Render status | Required action |
|---|---|---|
| React, Express, tRPC, responsive dashboards, SOS UI, geofencing logic, E-FIR, and offline browser packets | Portable | Export the Git repository and deploy as a Node Web Service. |
| Production server | Portable | The server already honors Render's `PORT` environment variable. |
| Database schema | Portable with a MySQL/TiDB-compatible database | Provision an external MySQL/TiDB-compatible database, run Drizzle migrations, and migrate required data. The project is configured for the MySQL dialect, not PostgreSQL. |
| Manus OAuth | Not portable | Replace it with an external authentication provider and register the Render callback URL. |
| Built-in AI risk analysis | Not portable | Replace the AI adapter with an external LLM provider, then store that provider's key only in Render Environment settings. |
| Owner SOS notifications | Not portable | Replace the owner-notification adapter with an email, SMS, webhook, or push provider. |
| Maps, static-map proxy, and storage proxy | Not portable as currently wired | Use direct Google Maps credentials and an independent object-storage provider such as S3-compatible storage. |
| Demo phone code `12345` | Portable | It is browser-local demo behavior. It does not configure production SMS verification. |

## Step 1: Export the source code

Open the SafeVoyage project in Manus and use **Settings → GitHub** to export it to a repository that you control. Keep the repository private until you have replaced the platform-managed integrations and checked that no secrets were committed. Never export or commit `.env` files, cookies, database URLs, Forge keys, OAuth secrets, or service credentials.

Clone the exported repository locally and confirm the release builds:

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm test
pnpm build
```

Push the tested code to GitHub, GitLab, or Bitbucket. Render deploys from a linked repository; it does not deploy an already-hosted `manus.space` URL.

## Step 2: Make the application independent of Manus-managed services

Complete this step **before** enabling real tourists or authorities on Render. The existing login callback, AI, maps/storage proxies, and owner notifications call platform-managed services. They need provider-neutral replacements and regression tests.

| Existing capability | Migration outcome to implement |
|---|---|
| Role-based sign-in | Replace Manus OAuth with an external identity provider or your own secure session system. Preserve the existing `admin` and `user` role checks. |
| AI safety assessment | Replace `invokeLLM()` with a server-side adapter for your selected LLM provider. Retain the conservative fallback when the provider is unavailable. |
| SOS owner alert | Replace `notifyOwner()` with a confirmed email, webhook, SMS, or push adapter. Validate alert delivery and failures. |
| Google maps/static fallback | Supply your own Maps API configuration and restrict its key to the deployed domain. |
| Storage links | Move files to your own S3-compatible bucket and replace the `/manus-storage/*` proxy dependency. |

## Step 3: Provision the database

The project currently has Drizzle configured with `dialect: "mysql"`. Use a MySQL- or TiDB-compatible database reachable from Render. If you choose Render PostgreSQL instead, first perform a deliberate database migration: update the Drizzle dialect and schema definitions, generate PostgreSQL migrations, test all queries, and migrate the data. Do not point the Render deployment at the Manus-managed database unless you have authorized external database credentials and have confirmed that this is permitted.

After creating a separate database, add its connection string to Render as `DATABASE_URL`, then generate and apply the schema migration from a secure environment:

```bash
export DATABASE_URL='mysql://USER:PASSWORD@HOST:3306/safevoyage'
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

Migrate only the data you are authorized to move. Recreate or securely migrate the intended authority account and verify that its role remains `admin`; otherwise, the Authority Dashboard will not open.

## Step 4: Create the Render Web Service

In the [Render Dashboard](https://dashboard.render.com/), select **New → Web Service**, connect the repository, choose the production branch, and select **Node** as the runtime. Use the following configuration.

| Render field | Value |
|---|---|
| Build command | `corepack enable && pnpm install --frozen-lockfile && pnpm build` |
| Start command | `pnpm start` |
| Runtime | Node.js (use a version compatible with the lockfile; Node 22 is suitable for this project) |
| Health check | `/` after confirming the public home page returns HTTP 200 |
| Auto-deploy | Enable only after the independent auth, database, AI, maps, storage, and notification replacements have been tested. |

The production server reads the `PORT` variable supplied by Render. Do **not** hardcode a port and do **not** create a separate static-site service: SafeVoyage needs the Express server for tRPC, authentication, maps, and server-side safety workflows.

## Step 5: Add Render environment variables

In Render, open the Web Service and use **Environment** to set secrets. Render supports environment variables and recommends keeping credentials out of source control.[1]

| Variable | Required | Render value |
|---|---:|---|
| `NODE_ENV` | Yes | `production` |
| `DATABASE_URL` | Yes | Connection string for the new MySQL/TiDB-compatible database |
| `JWT_SECRET` | Yes | A newly generated high-entropy secret unique to Render |
| Auth-provider variables | Yes | Values for the new independent OAuth/authentication implementation |
| LLM provider key | Yes for AI | A secret for the replacement AI adapter |
| Maps API key | Yes for interactive maps | Your own restricted API key, if using Google Maps |
| Object-storage variables | If storage is enabled | Credentials for your independent S3-compatible storage |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional | Add only if you intentionally enable SOS emergency-contact email |
| Twilio/SMS provider variables | Optional | Add only after replacing the demo OTP with verified SMS |

Do **not** set `BUILT_IN_FORGE_API_KEY`, `BUILT_IN_FORGE_API_URL`, `VITE_FRONTEND_FORGE_API_KEY`, `VITE_FRONTEND_FORGE_API_URL`, `OAUTH_SERVER_URL`, or the current `VITE_APP_ID` as a shortcut. They are part of the current Manus-hosted integration design and do not make the system portable.

## Step 6: Deploy, validate, then set a custom domain

Deploy first to the generated `onrender.com` address. Perform a controlled validation with a tourist and an authority account: sign in, send a GPS update, trigger a test SOS, verify the authority queue, test zone-entry/exit notices, run the AI fallback and connected-provider paths, submit an E-FIR, and confirm database persistence. Use test accounts and never create a false real-world emergency.

When the Render URL is validated, attach a domain that you own under the service's **Settings → Custom Domains** section. Render then provides the DNS records to add at your domain registrar, verifies the domain, and provisions TLS.[2] The existing `safetravel-8kwqbppc.manus.space` subdomain remains a Manus-hosted address; it cannot be used as a Render custom domain.

## Recommended choice

If you only need a production website and custom domain, continue with the existing Manus deployment and add a custom domain in its project settings. That keeps the current authentication, AI, notifications, managed database, maps, and storage integration working without a re-platforming project. Choose Render only if you specifically want to own and operate replacements for every managed dependency described above.

## References

[1]: https://render.com/docs/configure-environment-variables "Render: Environment Variables and Secrets"
[2]: https://render.com/docs/custom-domains "Render: Custom Domains"
[3]: https://render.com/docs/deploy-node-express-app "Render: Deploy a Node Express App"
