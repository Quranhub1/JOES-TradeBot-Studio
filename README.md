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

## Production work required before launch

1. Authentication, customer accounts and role-based administration.
2. PostgreSQL data model for users, licences, bot configurations, billing events and audit records.
3. Payment provider integration for recurring subscriptions, one-time purchases, verified webhooks, cancellations and refunds.
4. Server-side licence enforcement and secure bot distribution/update mechanisms.
5. Broker/exchange adapter service with encrypted server-side API-key storage. Never expose exchange secrets in browser code or local storage.
6. Paper-trading engine, market data ingestion, backtesting with fees/slippage, monitoring and alerts.
7. Live execution only after explicit opt-in, risk limits, kill switch, idempotent order handling, audit logging, security review and applicable legal/compliance review.

## Suggested production architecture

- Frontend: Next.js or React.
- API and identity: authenticated server-side API with role-based access.
- Database: PostgreSQL.
- Billing: Stripe or equivalent, with verified webhooks.
- Execution: isolated worker services and broker-specific adapters.
- Secrets: managed secret storage; credentials never stored in client-side bundles.
- Observability: structured logs, metrics, alerts and immutable execution audit trail.

## Disclaimer

Trading involves risk, including loss of capital. Backtests and simulated results do not guarantee future results. This prototype is not financial advice and does not execute live trades.
