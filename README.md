# JOES TECHNOLOGIES — TradeBot Studio

TradeBot Studio is the JOES TECHNOLOGIES trading-bot business MVP. The current GitHub Pages app provides a strategy catalogue, customer account interface, paper-configuration workflow and proposed monthly/lifetime pricing.

## Run locally

Serve this directory with a static web server (for example, `python3 -m http.server 8080`) and open `http://localhost:8080`. For local authentication, provide the Supabase browser configuration in `supabase-config.js` (do not commit secret/service-role keys).

## Current capabilities

- Three catalogue entries: trend following, mean reversion and breakout monitoring.
- Supabase email/password registration, sign-in, password reset and sign-out UI.
- Customer profile synchronization and user-owned paper bot configuration CRUD through Supabase.
- Guest paper configurations remain browser-local and are not automatically imported into customer accounts.
- Paper-only mode is enforced by the database schema.
- Risk controls and some workspace preferences remain browser-local prototypes.
- Proposed monthly and lifetime pricing presentation (Starter $19/$199, Professional $49/$499, Business $149/$1,499; USD).
- Read-only customer licence dashboard backed by Supabase Row Level Security.

## Commercial model

Monthly subscriptions provide access while active. Lifetime purchases are one-time entitlements to a defined product/version; hosting, market data, maintenance and premium support must be specified separately. Prices are proposed launch prices, not active offers.

## Backend and deployment

The dedicated Supabase project is `JOES-TradeBot-Studio` (`kzhkqidhtybxupmdrvfk`, Singapore). The initial migration creates profiles, bot_configs, licenses, billing_events and audit_events with Row Level Security. The GitHub Pages workflow builds the static site and injects `SUPABASE_URL` and `SUPABASE_ANON_KEY` from repository Actions secrets. A Supabase publishable key is suitable for browser use; never expose a service-role/secret key.

Before customer onboarding, configure Supabase Auth Site URL and Redirect URLs for the deployed Pages URL, enable email/password auth, configure production SMTP, and test confirmation/reset flows. Verify ownership isolation with at least two test accounts.

## Not implemented

- Payment checkout, verified payment webhooks or automated licence provisioning.
- Server-side entitlement enforcement in a production application flow.
- Trading engine, live market data, backtesting or broker/exchange execution.
- Team administration, bot distribution/update infrastructure or production monitoring.

Until the Edge Functions are deployed and configured, checkout remains unavailable. When configured, checkout is created server-side and licence activation is driven only by signed Stripe webhook events; a browser success redirect is never treated as proof of payment. Existing licence records are displayed read-only from the authenticated customer account. Do not enable live trading until a separately reviewed execution service, encrypted server-side credentials, risk limits, kill switch, audit trail and applicable legal/compliance controls are in place.

## Suggested production architecture

- Frontend application with authenticated, protected routes.
- Supabase Auth and PostgreSQL with Row Level Security.
- Server-side checkout and signed, idempotent payment webhooks.
- Isolated paper/live execution workers and broker-specific adapters.
- Managed secret storage, monitoring, alerts and immutable execution audit logs.

## Disclaimer

Trading involves risk, including loss of capital. Simulated or backtested results do not guarantee future results. This prototype does not execute live trades.


## Stripe billing setup (not yet live)

The repository includes two Supabase Edge Functions:
- `create-checkout-session`: requires a valid Supabase user JWT, accepts only a plan key and billing type, and chooses the Stripe Price ID from server-side environment variables.
- `stripe-webhook`: verifies the raw request body with Stripe's signature, validates the session's actual Price ID and payment mode against the configured mapping, records event IDs for retry safety, and updates server-managed licence rows.

Before deployment, configure these Supabase Edge Function secrets:
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (webhook only; never expose in the browser)
- `APP_BASE_URL=https://quranhub1.github.io/JOES-TradeBot-Studio`
- `STRIPE_PRICE_STARTER_MONTHLY`, `STRIPE_PRICE_STARTER_LIFETIME`
- `STRIPE_PRICE_PROFESSIONAL_MONTHLY`, `STRIPE_PRICE_PROFESSIONAL_LIFETIME`
- `STRIPE_PRICE_BUSINESS_MONTHLY`, `STRIPE_PRICE_BUSINESS_LIFETIME`

Apply the Stripe idempotency migration, deploy the functions, then register the deployed `stripe-webhook` URL in Stripe for checkout completion, async payment success, subscription updated/deleted, invoice paid and invoice payment failed events. Test only in Stripe test mode first. Do not configure live-mode keys until test events and account-isolation checks pass. Lifetime licence terms (covered version, hosting, market data, maintenance and support) must be finalized before sales.
