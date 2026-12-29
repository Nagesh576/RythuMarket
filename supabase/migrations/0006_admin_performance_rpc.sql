-- ============================================================================
-- RythuMarket — Migration 0006: Single-RPC Fast Admin Dashboard Summary
-- Replaces 10+ client round-trips with one indexed PostgreSQL RPC (~15ms)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_summary()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Administrator authorization required';
  END IF;

  SELECT jsonb_build_object(
    'users', (SELECT COUNT(*) FROM public.profiles),
    'farmers', (SELECT COUNT(*) FROM public.farmer_profiles),
    'verifiedFarmers', (SELECT COUNT(*) FROM public.farmer_profiles WHERE verification_status = 'verified'),
    'buyers', (SELECT COUNT(*) FROM public.buyer_profiles),
    'deliveryPartners', (SELECT COUNT(*) FROM public.delivery_partner_profiles),
    'activeProducts', (SELECT COUNT(*) FROM public.products WHERE status = 'active'),
    'pendingProducts', (SELECT COUNT(*) FROM public.products WHERE approval_status = 'pending'),
    'totalOrders', (SELECT COUNT(*) FROM public.orders),
    'pendingOrders', (SELECT COUNT(*) FROM public.orders WHERE status IN ('order_placed', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery')),
    'completedOrders', (SELECT COUNT(*) FROM public.orders WHERE status = 'delivered'),
    'cancelledOrders', (SELECT COUNT(*) FROM public.orders WHERE status = 'cancelled'),
    'gmv', COALESCE((SELECT SUM(total_amount) FROM public.orders WHERE status NOT IN ('cancelled', 'refunded')), 0),
    'platformRevenue', COALESCE((SELECT SUM(commission_amount) FROM public.farmer_orders WHERE status NOT IN ('cancelled', 'refunded')), 0),
    'pendingSettlements', COALESCE((SELECT SUM(net_payout_amount) FROM public.farmer_settlements WHERE status IN ('pending', 'eligible')), 0),
    'openTickets', (SELECT COUNT(*) FROM public.support_tickets WHERE status IN ('open', 'in_progress')),
    'orders', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', o.id,
        'total_amount', o.total_amount,
        'status', o.status,
        'payment_method', o.payment_method,
        'created_at', o.created_at
      ) ORDER BY o.created_at ASC)
      FROM public.orders o
    ), '[]'::jsonb),
    'districtStats', COALESCE((
      SELECT jsonb_agg(row_to_json(t))
      FROM (
        SELECT d.name AS district, COUNT(p.id) AS products
        FROM public.products p
        JOIN public.districts d ON d.id = p.district_id
        WHERE p.status = 'active'
        GROUP BY d.name
        ORDER BY COUNT(p.id) DESC
        LIMIT 10
      ) t
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;
