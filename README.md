# JOES TradeBot Studio

Trading software development and licensing workspace for JOES TECHNOLOGIES.

## Initial release

This repository currently contains a frontend prototype for the commercial licensing model:

- Monthly subscriptions with a one-month demo expiry.
- Lifetime licences with no expiry for the purchased bot version.
- Basic, Standard and Advanced proposed UGX pricing tiers.
- Demo licence issuance, local browser storage, status display and key copying.
- Initial product catalogue for MT5, MT4, TradingView and Python.

## Run locally

Requirements: Node.js 20 or newer.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite.

## Validate

```sh
npm test
npm run build
```

## Important production boundary

This is a UI and domain-logic prototype, not a production licensing or payment service. Demo records are stored in the browser's local storage and can be edited by the browser user. Licence keys are not yet verified by a trusted server or by trading terminals. No real payment processing, account authentication, MT4/MT5 execution, brokerage connection or automated trading is implemented.

Before accepting payments or issuing commercial licences, implement a backend with authenticated client/admin roles, a database, payment-provider webhook verification, server-side licence status checks, audit logs, rate limiting, secure key handling and terminal-side validation. Do not treat a client-side record as proof of payment or entitlement.

## Commercial terms

A lifetime licence means permanent use of the purchased bot version. Updates to future major versions, hosting and ongoing support may be separate paid services. Prices in this prototype are proposed launch prices and require business approval.

## Roadmap

1. Licensing API and persistent database.
2. Client and administrator authentication.
3. Payment integration and verified subscription renewals.
4. MT5 Expert Advisor framework and secure licence validation.
5. MT4, TradingView and Python adapters.
6. Backtesting, reporting, monitoring and customer self-service.
