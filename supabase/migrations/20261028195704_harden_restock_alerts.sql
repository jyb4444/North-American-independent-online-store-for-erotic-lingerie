-- Restock subscriptions are accepted only through the rate-limited server route.
-- The service role bypasses RLS, so client roles need no direct table privileges.
alter table public.restock_alerts enable row level security;

drop policy if exists "Service role manages restock alerts" on public.restock_alerts;
drop policy if exists "Anyone can subscribe to restock alert" on public.restock_alerts;

revoke all on table public.restock_alerts from public, anon, authenticated;
grant select, insert, update, delete on table public.restock_alerts to service_role;

-- The notification worker scans only pending alerts. Keep that queue lookup small
-- as delivered rows accumulate.
create index if not exists restock_alerts_pending_created_idx
  on public.restock_alerts (created_at, id)
  where notified = false;
