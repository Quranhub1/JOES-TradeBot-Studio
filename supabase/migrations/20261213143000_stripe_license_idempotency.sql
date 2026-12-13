-- Add unique provider identifiers so webhook retries can safely upsert licence records.
-- NULL values remain allowed for licences that have not completed checkout.
alter table public.licenses
  add constraint licenses_provider_checkout_session_id_key
  unique (provider_checkout_session_id);

alter table public.licenses
  add constraint licenses_provider_subscription_id_key
  unique (provider_subscription_id);

create index if not exists licenses_provider_customer_idx
  on public.licenses (provider_customer_id);
