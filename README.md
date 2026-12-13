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
- Proposed monthly and lifetime pricing presentation (Starter $19/$199, Professional $49/$499, Business $149/$1,499; USD).\n- Read-only customer licence dashboard backed by Supabase Row Level Security.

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

Plan selection remains informational. The app does not collect payments or activate licences. Existing licence records are displayed read-only from the authenticated customer account. Do not enable live trading until a separately reviewed execution service, encrypted server-side credentials, risk limits, kill switch, audit trail and applicable legal/compliance controls are in place.

## Suggested production architecture

- Frontend application with authenticated, protected routes.
- Supabase Auth and PostgreSQL with Row Level Security.
- Server-side checkout and signed, idempotent payment webhooks.
- Isolated paper/live execution workers and broker-specific adapters.
- Managed secret storage, monitoring, alerts and immutable execution audit logs.

## Disclaimer

Trading involves risk, including loss of capital. Simulated or backtested results do not guarantee future results. This prototype does not execute live trades.
