# Deploying Halimun Coffee

This guide takes the project from a fresh clone to a public demo on Vercel with a Neon Postgres database.

## 1. Database (Neon)

1. Create the database from the Vercel dashboard (Storage, then Neon), or create a Neon project directly. A separate
   branch or project for production keeps demo data away from development data.
2. Copy two connection strings:
   - `DATABASE_URL`: the pooled connection string, used by the running app.
   - `DIRECT_URL`: the direct (unpooled) connection string, used by `prisma migrate deploy`.

   The Vercel and Neon integration names the direct string `DATABASE_URL_UNPOOLED`. `prisma.config.ts` reads that
   name too, so with the integration you do not need to add `DIRECT_URL` yourself.

## 2. Vercel project

1. Import the GitHub repository in Vercel. The framework preset is Next.js.
2. Set the build command to:

   ```bash
   prisma migrate deploy && next build
   ```

3. Add these environment variables. Scope the database variables (`DATABASE_URL`, `DIRECT_URL`) to **Production
   only**, or enable Neon preview branches so each preview gets its own database. Otherwise every preview build runs
   `prisma migrate deploy` against the production database. `vercel.json` also skips non-main builds (see section 4).

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | pooled Neon connection string |
   | `DIRECT_URL` | direct Neon connection string (or `DATABASE_URL_UNPOOLED` from the integration) |
   | `SESSION_SECRET` | at least 32 random characters, for example `openssl rand -base64 48` |
   | `CRON_SECRET` | a long random string; the daily reset needs it |
   | `DEMO_PASSWORD` | password of the demo owner account (default `roastday47`) |
   | `NEXT_PUBLIC_SITE_URL` | the public URL, for example `https://<demo-url>` |

   Notes:
   - `SESSION_SECRET` is never used directly. Two keys are derived from it with HMAC: one signs the session cookie,
     the other hashes IP addresses for the rate limiter. Rotating it signs everyone out and resets rate limit keys.
   - `CRON_SECRET` is required. If it is missing, `/api/cron/reset` fails closed with a 500 and the demo is never reset.
     Vercel sends it automatically as `Authorization: Bearer <CRON_SECRET>`.
   - If you change `DEMO_PASSWORD`, the login form still prefills the default password, so the prefilled password no
     longer matches. The "Enter the demo as owner" button is unaffected.

4. Deploy.

## 3. Seed the demo data once

The first deploy has an empty database. Seed it once from your machine, with production values in the environment:

```bash
DATABASE_URL="<pooled url>" DIRECT_URL="<direct url>" npm run db:seed
```

The first build prerendered the store against an empty database, and the store page refreshes only once an hour. After
seeding, trigger the cron once (Settings, then Cron Jobs, then Run) or redeploy, so the store shows the beans straight
away. After that the daily cron keeps the data fresh.

## 4. Daily reset (Vercel Cron)

`vercel.json` already contains the schedule:

```json
{
  "ignoreCommand": "[ \"$VERCEL_GIT_COMMIT_REF\" != \"main\" ]",
  "crons": [{ "path": "/api/cron/reset", "schedule": "0 17 * * *" }]
}
```

Vercel cron runs in UTC, so `0 17 * * *` is 00:00 WIB (UTC+7). On the Hobby plan Vercel only
guarantees that the job fires somewhere within that hour, so the reset happens around midnight WIB, not exactly at
00:00. After the first deploy open the project's Settings, then Cron Jobs, and confirm the job is listed. You can
trigger it once from there to test it.

`ignoreCommand` makes Vercel skip the build for every branch except `main` (exit code 0 skips), so preview deploys
never run `prisma migrate deploy`.

The "Reset demo data" button in the admin runs the same reset, limited to one run per five minutes for everyone.

## 5. Things to know in production

- **Client IP headers.** Checkout and login rate limits identify visitors by `x-real-ip`, then the right-most
  `x-forwarded-for` entry. On Vercel `x-real-ip` is set by the platform and can be trusted. Behind any other proxy or
  CDN, verify which headers it overwrites before relying on them.
- **Sessions are stateless.** The session is a signed cookie that lives for 8 hours. Signing out only clears the
  cookie in that browser; a copied token stays valid until it expires or `SESSION_SECRET` changes. In production the
  cookie is named `__Host-halimun_session` and is `Secure`.
- **Public demo.** The owner account is public on purpose. Do not store real data in this app.

## 6. Smoke test after deploy

1. Open `<demo-url>`, add a bag to the cart and place an order.
2. Use "See this order in the admin demo", enter the demo, and move the order to Roasting.
3. In Beans, change a price and confirm the store shows it.
4. Re-record the demo video against the live site:

   ```bash
   DEMO_URL=https://<demo-url> npx tsx scripts/record-demo.ts
   ```
