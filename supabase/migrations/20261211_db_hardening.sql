-- DB hardening: indexes for real queries, sold-twice guard, money checks, tighter grants.
-- Idempotent and non-destructive. Mirrors supabase/init.sql (the source of truth); apply after 20261122_payments.sql.
BEGIN;

-- 1. "condition" left the shop: keep the column and its data, just stop requiring it.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'condition') THEN
    ALTER TABLE public.products ALTER COLUMN condition DROP NOT NULL;
  END IF;
END $$;

-- 2. The order that bought a piece; set it with `WHERE sold_order_id IS NULL OR sold_order_id = <this order>` (fewer rows = already sold).
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sold_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL;

-- 3. Money can't be negative (NOT VALID: new and changed rows only).
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_money_check' AND conrelid = 'public.orders'::regclass) THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_money_check CHECK (
      shipping_cost_eur >= 0 AND (total_local IS NULL OR total_local >= 0) AND (exchange_rate IS NULL OR exchange_rate > 0)
    ) NOT VALID;
  END IF;
END $$;

-- 4. Indexes for the queries in src/.
CREATE INDEX IF NOT EXISTS idx_products_listed_created ON public.products(created_at DESC) WHERE is_available;
CREATE INDEX IF NOT EXISTS idx_products_listed_price ON public.products(price_eur) WHERE is_available;
CREATE INDEX IF NOT EXISTS idx_products_sold_order ON public.products(sold_order_id) WHERE sold_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_items_product ON public.order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_fetched ON public.exchange_rates(fetched_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_requests_created ON public.contact_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_order ON public.blog_posts(published_at DESC NULLS LAST, id DESC) WHERE is_published;

-- 5. reserve_products: empty search_path, and a piece that is no longer for sale can't be reserved.
CREATE OR REPLACE FUNCTION public.reserve_products(
  p_order_id UUID,
  p_product_ids UUID[],
  p_expires_at TIMESTAMPTZ
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  wanted INT;
  reserved INT;
BEGIN
  SELECT count(DISTINCT pid) INTO wanted FROM unnest(p_product_ids) AS pid;

  DELETE FROM public.product_reservations
  WHERE product_id = ANY (p_product_ids) AND expires_at < now();

  INSERT INTO public.product_reservations (product_id, order_id, expires_at)
  SELECT p.id, p_order_id, p_expires_at FROM public.products p
  WHERE p.id = ANY (p_product_ids) AND p.is_available
  ON CONFLICT (product_id) DO NOTHING;
  GET DIAGNOSTICS reserved = ROW_COUNT;

  IF reserved < wanted THEN
    DELETE FROM public.product_reservations WHERE order_id = p_order_id;
    RETURN FALSE;
  END IF;
  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_products(UUID, UUID[], TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_products(UUID, UUID[], TIMESTAMPTZ) TO service_role;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 6. Grants: contact requests are written only by /api/contact (service_role, rate-limited);
--    reservations only by the server.
DROP POLICY IF EXISTS contact_requests_insert ON public.contact_requests;
REVOKE INSERT ON public.contact_requests FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.product_reservations FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.product_reservations TO service_role;

COMMIT;
