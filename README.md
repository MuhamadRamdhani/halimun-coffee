# Halimun Coffee Roasters

> **Concept project.** Halimun is not a real business. It is a portfolio piece: a working coffee store and the
> roastery admin behind it, built end to end. No payment is taken and no real personal data should be entered.

A small-batch roaster sells single-origin Indonesian coffee. Customers order on the store. The owner sees the order in
the admin, plans Monday's roast from the orders waiting, logs batches with live roast math, and edits prices that show
up on the store right away.

- Live store: `<demo-url>`
- Live admin: `<demo-url>/admin`
- Demo video: `<demo-video-url>`

![Store home page](docs/images/store-home.png)

## Try the demo

The admin is public on purpose. Open `<demo-url>/admin` and press **Enter the demo as owner**. No account is needed.

You can also sign in with email: `owner@halimun.demo` and the password prefilled in the form (the default is
`roastday47`; it matches `DEMO_PASSWORD`, see [docs/DEPLOY.md](docs/DEPLOY.md)).

Demo data is shared by every visitor and resets every day around midnight WIB. There is also a **Reset demo data** button in
the admin, limited to one reset per five minutes for everyone. Checkout is rate limited per connection.

A good first run:

1. On the store, add a bag of Gayo to the cart and check out.
2. On the confirmation page choose **See this order in the admin demo**.
3. The order opens in the admin with the customer's email and address masked. Press **Start roasting**.
4. Open **Beans**, change a price, and reload the store.

## What is inside

**Store**: landing page with a scroll story, bean cards with a 250 g / 1 kg toggle, a bag drawer that survives reload,
a V60 brew calculator, checkout and an order status page reachable only with its private link.

**Admin**:

- **Overview**: roast plan for the next roast day, order pipeline, weekly output chart, latest orders.
- **Orders**: filter, search, detail drawer and one-step status moves. Store customers' email and address are masked
  on the server before they reach the browser.
- **Roast batches**: log a batch with live weight loss, development time and DTR. Saving decrements green stock.
- **Beans**: price, tasting notes, shelf stock and availability. Saving updates the store.

## Stack

- Next.js (App Router, React Server Components) and TypeScript
- Tailwind CSS v4 with design tokens, dark mode from the OS setting
- GSAP and ScrollTrigger for the scroll story and hero intro
- Postgres on Neon through Prisma
- Zod for validation, `jose` for signed session cookies, `bcryptjs` for the demo password
- Vitest and Testing Library for unit, component and integration tests; Playwright for end to end checks

## Run it locally

```bash
npm install
cp .env.example .env     # fill in the values, see below
npm run db:migrate       # create tables in your development database
npm run db:seed          # load the demo data
npm run dev              # http://localhost:3000
```

Environment variables (see `.env.example`):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | pooled Postgres connection string |
| `DIRECT_URL` | direct connection string used by migrations |
| `TEST_DATABASE_URL` | separate database schema for integration tests (`?schema=test`) |
| `SESSION_SECRET` | at least 32 random characters; signs sessions and hashes IPs for rate limits |
| `CRON_SECRET` | protects the daily reset route |
| `DEMO_PASSWORD` | password of the demo owner account |
| `NEXT_PUBLIC_SITE_URL` | public URL used for metadata |

Useful scripts:

```bash
npm test               # unit and component tests
npm run test:int       # integration tests against the test schema
npm run e2e            # Playwright: builds the app against the test schema on port 3200
npm run typecheck && npm run lint
```

### Test database

Integration and end to end tests need their own schema so they never touch development data. Create `.env.test` (it is
git-ignored) with these values, where every connection string ends in `?schema=test`:

```bash
TEST_DATABASE_URL=<connection string>?schema=test
DATABASE_URL=<same string, also ending in ?schema=test>
DIRECT_URL=<direct connection string>?schema=test
SESSION_SECRET=<at least 32 random characters>
CRON_SECRET=<any string>
```

Then create the tables in that schema once. The script refuses to run unless `DIRECT_URL` targets `schema=test`:

```bash
npm run db:migrate:test
```

End to end runs read `.env.test`, which must point at the `test` schema, and build into `.next-e2e` so a running
`next dev` is not disturbed. To record the demo video again: `npx tsx scripts/record-demo.ts`.

Deploying to Vercel and Neon is covered in [docs/DEPLOY.md](docs/DEPLOY.md).

## How the roast plan works

Everything is built around one rule: **the roastery roasts on Mondays (WIB)**. The current roast day is today if it is a
Monday, otherwise the next Monday. Orders in the `new` state are the ones waiting for that roast.

For every bean on sale the plan computes, in kilograms of roasted coffee:

```
for orders   = sum of (bag size in kg x quantity) over orders in "new"
roast target = for orders + café shelf
green needed = roast target / (1 - 0.16)        # roasting loses about 16% of the weight
short        = green needed > green in stock
```

The Overview shows the target, the green coffee needed against what is in stock (a warning pill and a short-by figure
when stock will not cover it), and what has already been logged for the day. The headline sentence changes with the
day: on Monday it says the roast is today, otherwise it names the next roast date.

Logging a batch checks the numbers before saving: green weight up to the 15 kg drum, roasted weight below green, first
crack before drop, temperature and Agtron in range. The form shows weight loss, development time (drop minus first
crack) and DTR (development divided by drop) as you type, with a Typical badge when the loss is 14 to 18% and DTR is
18 to 25%. Saving subtracts the green weight from stock in the same transaction, so two people cannot overdraw it.

## How the scroll story works

The "How it's made" section pins a panel while three steps (cherry, roast, cup) scroll past. A GSAP ScrollTrigger
ties a progress value to the scroll position with `scrub`, from when the roast step enters the viewport to when it
leaves. That value draws the roast curve, moves the bean-temperature readout and darkens the bean, so the chart plays
forward and backward with the scroll wheel instead of running on a timer. An IntersectionObserver decides which of the
three steps is active.

Motion is optional. With `prefers-reduced-motion: reduce` the ScrollTrigger is never created and the scene starts at
its finished state (the curve fully drawn, the readout showing "Dropped"), as it also does if JavaScript is
unavailable. Fog drift and the hero intro are switched off the same way, and an end to end test checks the
reduced-motion state.

## Quality checks

- Unit, component and integration tests: `npm test` and `npm run test:int`.
- Playwright covers the main flow (store, checkout, admin order, status move, price change) and checks for horizontal
  scroll and console errors at 375 px.
- Lighthouse on the production build, mobile preset, Lighthouse 12 CLI against `next start`:

  | Performance | Accessibility | Best practices | SEO |
  | --- | --- | --- | --- |
  | 52 | 96 | 100 | 100 |

  The performance score was measured on a low-powered laptop (Lighthouse CPU benchmark index 601, where the 4x mobile
  throttle assumes roughly 1000), so it understates a typical machine, and it is below the target of 90. The cost is
  mostly hydration of the client-side store tree. Server-rendering more of the store is the next improvement.

## License

MIT. Copyright (c) 2026 Muhamad Ramdhani.
