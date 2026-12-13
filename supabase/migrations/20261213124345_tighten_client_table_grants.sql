-- Tighten Data API table privileges. RLS remains the row-level boundary.
revoke all privileges on table public.profiles from anon, authenticated;
revoke all privileges on table public.bot_configs from anon, authenticated;
revoke all privileges on table public.licenses from anon, authenticated;
revoke all privileges on table public.billing_events from anon, authenticated;
revoke all privileges on table public.audit_events from anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.bot_configs to authenticated;
grant select on table public.licenses to authenticated;
