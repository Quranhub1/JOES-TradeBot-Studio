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
2. Migrations `20261213000100_tradebot_accounts_and_licensing.sql` and `20261213124345_tighten_client_table_grants.sql` are applied. All five public tables have RLS enabled. Direct client grants are least-privilege: profiles select/insert/update, bot_configs CRUD, licenses select-only, and no client access to billing_events or audit_events.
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

## Not yet implemented

Checkout, payment webhooks, server-side licence provisioning and live trading are not enabled. Keep all exchange/broker credentials and payment-provider secret keys server-side.
