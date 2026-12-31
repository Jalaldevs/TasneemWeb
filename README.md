# Tasneem.store

**[tasneem.store](https://tasneem.store/) is live.** It redirects to [www.tasneem.store](https://www.tasneem.store/). Namecheap manages DNS and the [Render service](https://tasneemweb.onrender.com/) serves the site and API. Checkout is disabled. See the [deployment checklist](docs/despliegue.md) and [three-step guide](docs/conectar-dominio.html) for the verified configuration, future payments and the planned Family Pack. The client tutorial is available in [English](docs/Namecheap-Render-EN.mp4) and [Spanish](docs/Namecheap-Render-ES.mp4).

A compact, responsive pricing page for the Tasneem mobile app. The page leads with Monthly and Yearly cards. The USD reference prices of $2.99 per month and $21.99 per year were provided by the project owner.

The public page shows the plans and opens the App Store and Google Play links. Subscriptions are handled in the mobile app. The page makes no sign-in or billing requests. The server and offer tests are retained for future work. Setting billing environment variables alone will not enable checkout on this page.

## Languages

The homepage, terms and privacy policy use the 32 languages listed in `js/languages.js`. Visitors can pick a language in the header. The site remembers that choice on the device and uses browser preferences on the first visit. Direct localized links such as `/lang/es/` and `/lang/ar/privacy/` open in the requested language. English uses the root paths and can be requested explicitly with `?lang=en`.

Edit the landing page layout in `scripts/home.html` and the website copy in `scripts/site/<language>.json`. Website strings take precedence over shared strings in `locales/<language>.json`. Run `npm run i18n:check` to validate the dictionaries, then `npm run build` to regenerate the three tracked English pages and the other 93 pages under the ignored `lang/` folder. Commit the English output with the source changes.

The build writes `dist/sitemap.xml` by discovering every public HTML page in the built site. Localized pages and future product pages are included automatically when their HTML is added to the build output; login, cart, admin and API routes are excluded. The deployed sitemap uses `https://tasneem.store` URLs.

## Run and verify

Node 24 or newer is required.

```sh
npm ci
npm run build
npm test
npm run dev
```

Open the local port printed by the server. `npm run dev` builds the site once and serves the production output. For a full-site Render deployment, use `npm run build` as the build command and `npm run preview` as the start command.

### Cloudflare Pages frontend with Render API

This optional split deployment is independent of using Cloudflare as a DNS provider. Skip this section for the current full-site Render service. Before enabling billing there, check that `SITE_ORIGIN=https://www.tasneem.store` matches the current canonical address. The Pages example below assumes a future switch to the apex domain. Use an isolated test API and matching site origin for authenticated preview testing. Production rejects POST requests from a different origin.

The static frontend can be deployed to Cloudflare Pages while the Node API remains on Render. The Pages Function in `functions/api/[[path]].js` forwards `/api/*` requests, including cookies, to the Render service. `public/_routes.json` limits Function invocations to API paths so static files are served directly by Pages.

In Cloudflare Pages, connect this repository and set:

- Build command: `npm run build`
- Build output directory: `dist`
- Build environment variable: `NODE_VERSION=24`
- Functions environment variable: `RENDER_API_ORIGIN=https://tasneemweb.onrender.com`

Set `RENDER_API_ORIGIN` for both Production and Preview environments. Keep `SITE_ORIGIN=https://tasneem.store` on the Render service so its API accepts the browser's same-origin requests. Add the custom domain to the Pages project and follow Cloudflare's DNS instructions. After verifying the Pages site and its `/api/config` endpoint, remove the custom domains from Render; keep the Render service and its `onrender.com` hostname for API requests.

The browser tests check desktop and phone layouts, the confirmed reference prices, logo loading and legal pages. The API tests use mocked Spring responses to check account separation, checkout reservation, pending status and fail-closed behavior. Offer tests validate the live RevenueCat product mapping, cadence and trial wording.

## Integration reference for future web checkout

- `index.html`, `css/styles.css` and `js/site.js` contain the one-page interface.
- `js/offers.js` accepts only configured monthly and annual RevenueCat web packages with the expected product, interval, currency and complete renewal price. Prices shown for checkout come from the identified customer's current offering. A 7-day free trial is displayed only when that offering returns it for that customer. The site rejects other trial durations so it does not advertise the wrong terms.
- `server/index.mjs` exchanges Google or Apple ID tokens with the existing Spring `/auth/oauth` endpoint. It keeps Spring bearer and refresh tokens in an HTTP-only server session and obtains the stable numeric user ID from `/auth/me`. It checks `/subscriptions/status` before checkout and after purchase. A client-side purchase response never grants Premium.
- Before checkout, the website displays the signed-in Tasneem account and sign-in provider and asks the customer to confirm that they will use this account in the mobile app. The payment email is for billing and receipts, and does not choose the account receiving Premium. A purchase made while signed into a different Tasneem account requires support handling or use of that original account.
- Spring remains the owner of RevenueCat webhooks and the canonical `premium` entitlement. No webhook or second entitlement database was added to this website.
- `scripts/render-legal.mjs` generates `/privacy/` and `/terms/` from the existing English legal source with copy updated for optional web billing.

Set these environment variable names for deployment. Values belong in the hosting environment, never in the repository.

`SITE_ORIGIN`, `TASNEEM_API_BASE_URL`, `GOOGLE_WEB_CLIENT_ID`, `APPLE_SERVICE_ID`, `APPLE_REDIRECT_URI`, `RC_WEB_PUBLIC_KEY`, `RC_OFFERING_ID`, `RC_MONTHLY_PRODUCT_ID`, `RC_ANNUAL_PRODUCT_ID`, `ENABLE_LIVE_BILLING`.

The Apple variables are optional until its Services ID and return URL are registered for the website. Google sign-in needs the site origin on the OAuth client's authorized origins list. `RC_WEB_PUBLIC_KEY` is a public RevenueCat Web Billing SDK key. Sandbox keys start with `rcb_sb_`. A non-sandbox key requires HTTPS and `ENABLE_LIVE_BILLING=true`. No Stripe secret or RevenueCat secret key belongs in this project.

The RevenueCat dashboard still needs a web app whose monthly and annual products map to the existing `premium` entitlement, an active web offering, Stripe payment processing through RevenueCat Web Billing and a customer portal. Create each web product with a 7-day free trial and choose project-wide eligibility such as “Didn't have any subscription yet” to avoid a second trial after a mobile subscription. Use the same numeric App User ID on web and mobile so RevenueCat can check the customer's history. Eligible customers enter payment details at checkout, receive Premium during the trial, and are charged at the renewal price after 7 days unless they cancel. Customers without an eligible trial see the normal paid subscription terms. RevenueCat handles the trial and sends its purchase event to Spring; the website does not start a timer or grant access itself. Confirm the products' live amounts and terms before enabling checkout.

## Tasneem dashboard and Spring setup

Read-only dashboard review on 2026-12-28 found no web provider. The existing `default` offering contains the monthly and annual packages for the mobile stores. Connect [RevenueCat Billing with a Stripe sandbox](https://www.revenuecat.com/docs/web/web-billing/configuring-overview). Add USD 2.99 monthly and USD 21.99 annual web subscriptions to the shared `premium` entitlement and place each in the appropriate package (`$rc_monthly`, `$rc_annual`) in `default`. Keep the existing mobile products. Choose [trial duration and eligibility](https://www.revenuecat.com/docs/web/web-billing/product-setup) when creating the products. Set `RC_OFFERING_ID` to the chosen offering identifier and use the exact web product identifiers and public web SDK key in the other three RC variables.

The existing “Tasneem Backend” webhook is active for all apps, with recommended events and both environments, at `https://tasneemspring.onrender.com/api/v1/subscriptions/revenuecat-webhook`. The 20 visible deliveries were marked Sent. A test event or HTTP 200 alone does not demonstrate a Premium grant. Reuse this production destination. Spring compares the entire Authorization header with `REVENUECAT_WEBHOOK_SECRET`. Keep this secret on Spring only. Verify authenticated `GET /api/v1/subscriptions/status` returns 200 with a verified source for free and paid users. The site pauses checkout on a `stub` response or a failed check.

Before launch, address two risks in Spring. AuthService stores a single refresh token per user, so web sign-in can invalidate the app’s next refresh. Allow independent sessions or issue a separate web session. SubscriptionsService remembers only the most recent event per user. Persist event IDs, prevent ownership conflicts and reconcile current Premium state across stores, especially for transfers, overlapping purchases and grace periods. The existing handler already recognizes refund cancellations with `CUSTOMER_SUPPORT`. Test that path and expiration. Preserve the mobile status contract.

## Sandbox checkout checklist

1. Use a RevenueCat sandbox web key and set `TASNEEM_API_BASE_URL` to the isolated test backend with its own database. Route [sandbox events](https://www.revenuecat.com/docs/integrations/webhooks) there, using its own matching Authorization header and `REVENUECAT_ALLOW_SANDBOX=true` on that instance only. Keep the flag false in production. Spring acknowledges ignored sandbox events with HTTP 200. Use dedicated test identities and a test payment method.
2. Sign in with an existing Tasneem Google or Apple account. Confirm the numeric RevenueCat user ID matches `/auth/me`.
3. Check both plans' live localized prices, renewal intervals and customer-specific 7-day trial terms. Test an eligible customer and a customer who has already subscribed on mobile. Confirm an unavailable product has no checkout button.
4. Start a trial with a Stripe test payment method. Wait for the Spring webhook and verify `/subscriptions/status` grants Premium to that same account during the trial. Open the mobile app with that account and confirm Premium. Check the first charge or cancellation at the end of the accelerated sandbox trial.
5. Replay the same webhook event, then test cancellation, renewal, expiration, refund, billing issue and grace period. Confirm duplicate and stale events do not change another user's status.
6. Confirm a second Tasneem account stays free. Check Apple and Google subscribers see the correct website status and manage their subscriptions through their original store.

No live payment, dashboard configuration or real mobile cross-device test was performed during this implementation.
