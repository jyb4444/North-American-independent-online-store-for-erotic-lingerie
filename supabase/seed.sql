-- Local-only (runs on `supabase start` / `supabase db reset --local`, never on the hosted project).
--
-- Recent Supabase CLI versions no longer auto-grant table privileges on `public` to the API roles.
-- The hosted project was created with the legacy defaults (anon/authenticated/service_role get all
-- table privileges, RLS decides what is visible), and the app relies on that — e.g. the browser
-- writes wishlists/addresses directly. Mirror those defaults so local tests exercise the same
-- permission model as production.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
