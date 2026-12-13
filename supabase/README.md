# Supabase foundation

This folder contains the first production-backend schema foundation for JOES TradeBot Studio.

## Included

- Customer profiles linked to Supabase Auth users.
- User-owned paper bot configurations.
- Server-managed monthly and lifetime licence records.
- Private payment webhook idempotency records.
- Internal audit events.

## Configure a Supabase project

1. Use a dedicated Supabase project for TradeBot Studio. Do not point this app at an unrelated project.
2. Apply `migrations/20261213000100_tradebot_accounts_and_licensing.sql` in the Supabase SQL editor or through your reviewed migration workflow.
3. Configure Supabase Auth email confirmation, password policy, redirect URLs and SMTP before inviting customers.
4. Copy the project URL and publishable key into the hosting platform's public frontend configuration. A publishable key is designed for browser use; never put a secret/service-role key in frontend code.
5. Verify RLS policies using at least two test accounts. Confirm one customer cannot read or modify another customer's profile, configurations or licences.

## Licence and billing rules

- Browser clients may read their own licence records, but cannot create, activate, extend, cancel or refund licences.
- A trusted payment webhook must verify the provider signature, deduplicate provider event IDs, validate the product/price mapping, and update licence state server-side.
- Do not grant browser roles access to `billing_events` or `audit_events`.
- Treat a lifetime licence as a one-time entitlement to a defined product/version. Hosting, market data, maintenance and support terms must be explicit.
- Never trust a success redirect from checkout as proof of payment.

## Current boundary

This is a schema foundation only. It is not connected to a Supabase project, and it does not enable customer login, checkout, licence issuance or live trading yet. The available Supabase projects on the connected account were inactive when this work was prepared, so no database was changed.

The existing static frontend remains in demo mode until a dedicated active project and its public configuration are supplied. Keep all exchange/broker secrets and payment-provider secret keys server-side.
