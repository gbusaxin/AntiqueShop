-- verify_rls.sql — run in the SQL Editor after init.sql. Read-only.

-- 1. PROBLEMS: must return 0 rows. Every row is a hole a browser could use with the public key.
WITH api_role(r) AS (VALUES ('anon'), ('authenticated'))
SELECT 'RLS is off' AS problem, c.relname AS object, NULL AS role
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity
UNION ALL
SELECT 'can ' || priv || ' directly', tbl, r
FROM api_role, (VALUES
  ('public.orders', 'INSERT'), ('public.order_items', 'INSERT'),
  ('public.contact_requests', 'INSERT'),
  ('public.product_reservations', 'SELECT'), ('public.product_reservations', 'INSERT'),
  ('public.product_reservations', 'UPDATE'), ('public.product_reservations', 'DELETE')
) AS t(tbl, priv)
WHERE has_table_privilege(r, tbl, priv)
UNION ALL
SELECT 'can change own role', 'public.profiles.role', r
FROM api_role WHERE has_column_privilege(r, 'public.profiles', 'role', 'UPDATE')
UNION ALL
SELECT 'can call server-only function', f, r
FROM api_role, (VALUES
  ('public.increment_views(text)'),
  ('public.reserve_products(uuid, uuid[], timestamptz)'),
  ('public.handle_new_user()')
) AS t(f)
WHERE has_function_privilege(r, f, 'EXECUTE')
UNION ALL
SELECT 'SECURITY DEFINER without search_path = ''''', p.oid::regprocedure::text, NULL
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.prosecdef
  AND NOT coalesce(p.proconfig @> ARRAY['search_path=""'], false);

-- 2. RLS status of every public table (all should be true).
SELECT tablename, rowsecurity AS rls_enabled
FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;

-- 3. Policies (public tables and storage).
SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;

-- 4. What the browser roles may do on order and customer data (RLS still narrows rows).
SELECT table_name, grantee, string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')
  AND table_name IN ('orders', 'order_items', 'profiles', 'contact_requests', 'product_reservations')
GROUP BY table_name, grantee ORDER BY table_name, grantee;

-- 5. Who may call each function (increment_views / reserve_products: service_role only).
SELECT p.oid::regprocedure AS function, p.prosecdef AS security_definer, p.proconfig AS settings,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated,
  has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' ORDER BY 1::text;

-- 6. Indexes.
SELECT tablename, indexname, indexdef
FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname;

-- 7. Constraints added NOT VALID (checked for new rows only). To check old rows too:
--    ALTER TABLE public.orders VALIDATE CONSTRAINT orders_money_check;
SELECT conrelid::regclass AS table_name, conname, convalidated
FROM pg_constraint WHERE connamespace = 'public'::regnamespace AND NOT convalidated;
