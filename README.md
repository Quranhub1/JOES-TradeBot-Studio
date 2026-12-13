# JOES TECHNOLOGIES — TradeBot Studio

A responsive front-end MVP for a trading-bot product business. It includes a strategy catalogue, local paper-configuration workflow, risk-setting prototype, deployment list and monthly/lifetime licence pricing presentation.

## Run locally

No build step is required. Open `index.html` in a browser, or serve the directory:

```bash
python3 -m http.server 8080
```

Visit `http://localhost:8080`.

## Included in this MVP

- Responsive workspace navigation and dashboard.
- Three illustrative strategy entries: trend following, mean reversion and breakout monitoring.
- Create and remove local paper-trading configurations.
- Editable risk parameters stored in browser local storage.
- Monthly subscription and one-time lifetime licence pricing presentation.
- No exchange credentials and no live order execution.

## Commercial model

- **Monthly subscription:** recurring access while the subscription remains active.
- **Lifetime licence:** one-time payment for a defined product/version entitlement. Hosting, market data, maintenance and premium support may have separate terms.
- **Business tier:** team-oriented licensing and onboarding, subject to agreement.

The current prices are proposed launch prices in USD. Checkout buttons are intentionally placeholders: no payments are collected and no customer entitlements are issued.

## Backend foundation

The `supabase/` directory now contains an initial PostgreSQL schema for customer profiles, user-owned paper bot configurations, server-managed monthly/lifetime licences, private billing webhook idempotency records and internal audit events.

See [Supabase setup and security notes](supabase/README.md) and [the initial schema migration](supabase/migrations/20261213000100_tradebot_accounts_and_licensing.sql).

Important: the schema is committed as code but has **not** been applied to a database. The connected Supabase projects were inactive when this foundation was prepared. Customer authentication, payment processing and licence provisioning are not active.

## Production work required before launch

1. Connect a dedicated, active Supabase project; apply and test the migration with separate customer accounts.
2. Implement customer authentication, account recovery and protected application views.
3. Implement server-side checkout sessions and verified, idempotent payment webhooks for monthly and lifetime purchases.
4. Enforce licence entitlements server-side; browser clients must never be able to create or activate licences.
5. Build secure bot distribution/update mechanisms and admin operations.
6. Add a paper-trading engine, market data ingestion, backtesting with fees/slippage, monitoring and alerts.
7. Broker/exchange adapter service with encrypted server-side API-key storage. Never expose exchange secrets in browser code or local storage.
8. Live execution only after explicit opt-in, risk limits, kill switch, idempotent order handling, audit logging, security review and applicable legal/compliance review.

## Suggested production architecture

- Frontend: Next.js or React.
- Identity and database: Supabase Auth and PostgreSQL with Row Level Security.
- Billing: Stripe or equivalent, with server-verified webhooks.
- Execution: isolated worker services and broker-specific adapters.
- Secrets: managed secret storage; credentials never stored in client-side bundles.
- Observability: structured logs, metrics, alerts and immutable execution audit trail.

## Disclaimer

Trading involves risk, including loss of capital. Backtests and simulated results do not guarantee future results. This prototype is not financial advice and does not execute live trades.
