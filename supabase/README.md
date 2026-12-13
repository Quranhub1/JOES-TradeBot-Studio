# Supabase foundation

This folder contains the database and security foundation for JOES TradeBot Studio.

## Included

- Customer profiles linked to Supabase Auth users.
- User-owned paper bot configurations.
- Server-managed monthly and lifetime licence records.
- Private payment webhook idempotency records.
- Internal audit events.

## Project and configuration

1. The dedicated project `JOES-TradeBot-Studio` is active in Singapore (`kzhkqidhtybxupmdrvfk`).
2. Migrations `20261213000100_tradebot_accounts_and_licensing.sql`, `20261213124345_tighten_client_table_grants.sql` and `20261213125804_stripe_license_idempotency.sql` are applied. All five public tables have RLS enabled. Direct client grants are least-privilege: profiles select/insert/update, bot_configs CRUD, licenses select-only, and no client access to billing_events or audit_events.
3. GitHub Pages builds the static app and injects `SUPABASE_URL` and `SUPABASE_ANON_KEY` from repository Actions secrets. The frontend key must be a publishable/legacy anon key only; never expose a service-role/secret key.
4. Configure Supabase Auth Site URL and Redirect URLs for the deployed GitHub Pages URL and local development. Enable email/password auth and configure production SMTP.
5. Test confirmation, sign-in, reset and sign-out. Verify two separate customer accounts cannot read or mutate each other's profiles, bot configurations or licences.

## Current frontend integration

The static frontend includes email/password registration, sign-in, password reset and sign-out, plus a read-only customer licence list using the existing `licenses` SELECT grant and RLS policy. Customer profiles are upserted into `profiles`; paper configurations are loaded from and written to `bot_configs` with the authenticated `user_id`. New guest configurations are stored separately from signed-in customer data. Signed-in configurations are kept in memory and loaded from the user's RLS-protected rows. Legacy local configurations are not automatically imported because their original owner cannot be established safely. Some risk settings remain browser-local. End-to-end account and cross-user isolation tests still need to be performed before onboarding customers.

## Licence and billing rules

- Browser clients may read their own licence records, but cannot create, activate, extend, cancel or refund licences.
- A trusted server-side payment webhook must verify provider signatures, deduplicate provider event IDs, validate product/price mappings, and update licence state.
- Do not grant browser roles access to `billing_events` or `audit_events`.
- A lifetime licence must define the covered product/version. Hosting, market data, maintenance and support terms must be explicit.
- Never trust a checkout success redirect as proof of payment.

## Stripe billing implementation scaffold

The repository contains `create-checkout-session` and `stripe-webhook` Edge Functions plus `supabase/config.toml`:
- Checkout requires a verified Supabase JWT and derives the customer ID from that token. The browser sends only the selected plan and billing interval; Stripe Price IDs are resolved from server-side secrets.
- Webhook authentication is disabled at the platform JWT layer because Stripe does not send Supabase JWTs. The function verifies the raw body with `Stripe-Signature` using Stripe's asynchronous Web Crypto verifier.
- The webhook validates the checkout session's actual Price ID, payment mode, customer metadata and quantity before granting a licence.
- Billing event IDs are unique; licence rows have unique Stripe checkout-session and subscription identifiers so retries can safely upsert.
- Only the service-role-backed webhook writes licence, billing-event and audit rows. Browser clients remain read-only for licences and have no access to billing_events or audit_events.

Set these Supabase Edge Function secrets before deployment:
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_BASE_URL`, and all six `STRIPE_PRICE_<PLAN>_<MONTHLY|LIFETIME>` values. Never put these values in GitHub Pages variables, frontend JavaScript, or committed files.

Deploy `create-checkout-session` with JWT verification enabled and `stripe-webhook` with JWT verification disabled. Configure Stripe to send checkout completion, async payment success, subscription updated/deleted, invoice paid and invoice payment failed events to the webhook URL. Run test-mode payment and webhook tests before switching to live mode.

## Not yet production-ready

The scaffold is not deployed or configured yet, so checkout and payment processing remain unavailable. Live trading is not enabled. Keep all exchange/broker credentials and payment-provider secret keys server-side.
