# Supabase foundation

This folder contains the first production-backend schema foundation for JOES TradeBot Studio.

## Included

- Customer profiles linked to Supabase Auth users.
- User-owned paper bot configurations.
- Server-managed monthly and lifetime licence records.
- Private payment webhook idempotency records.
- Internal audit events.

## Configure a Supabase project

1. The dedicated project `JOES-TradeBot-Studio` is active in Singapore (`kzhkqidhtybxupmdrvfk`).
2. The initial migration `migrations/20261213000100_tradebot_accounts_and_licensing.sql` has been applied. The five expected public tables are present and RLS is enabled on each.
3. Configure Supabase Auth Site URL and Redirect URLs for the deployed GitHub Pages address and local development. Enable email/password sign-in and configure production SMTP before inviting customers.
4. The GitHub Pages workflow injects the project URL and publishable/anon key at build time. A publishable key is designed for browser use; never put a secret/service-role key in frontend code.
5. Verify RLS policies using at least two test accounts. Confirm one customer cannot read or modify another customer's profile, configurations or licences.

## Licence and billing rules

- Browser clients may read their own licence records, but cannot create, activate, extend, cancel or refund licences.
- A trusted payment webhook must verify the provider signature, deduplicate provider event IDs, validate the product/price mapping, and update licence state server-side.
- Do not grant browser roles access to `billing_events` or `audit_events`.
- Treat a lifetime licence as a one-time entitlement to a defined product/version. Hosting, market data, maintenance and support terms must be explicit.
- Never trust a success redirect from checkout as proof of payment.

## Current boundary

The database schema is deployed. The static frontend now includes a Supabase Auth interface for email/password registration, sign-in, password reset and sign-out. Complete the Auth URL/SMTP configuration and test the flow before customer onboarding. Bot configurations are still stored in browser localStorage and are not yet synchronized to `public.bot_configs`. Checkout, server-side licence issuance and live trading are not enabled. Keep all exchange/broker secrets and payment-provider secret keys server-side.
