-- ============================================================================
-- RythuMarket — Migration 0002: Database Functions, Triggers, RLS & Realtime
-- ============================================================================

-- 1. Security helper functions
CREATE OR REPLACE FUNCTION public.has_role(target_user_id UUID, target_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = target_user_id AND role = target_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(target_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(target_user_id, 'admin');
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(target_conversation_id UUID, target_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_members
    WHERE conversation_id = target_conversation_id AND user_id = target_user_id
  );
$$;

-- 2. Auth signup trigger: creates profile, non-admin role, and role-specific record
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT;
  default_lang TEXT;
  default_ts_state UUID;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'buyer');
  -- Strictly prevent privilege escalation via public registration
  IF requested_role NOT IN ('farmer', 'buyer', 'delivery_partner') THEN
    requested_role := 'buyer';
  END IF;

  default_lang := COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en');
  IF default_lang NOT IN ('en', 'te') THEN
    default_lang := 'en';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, phone, preferred_language)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.phone, NEW.raw_user_meta_data->>'phone'),
    default_lang
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, requested_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  SELECT id INTO default_ts_state FROM public.states WHERE code = 'TS' LIMIT 1;

  IF requested_role = 'farmer' THEN
    INSERT INTO public.farmer_profiles (user_id, farm_name, state_id)
    VALUES (
      NEW.id,
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'farm_name', ''), COALESCE(NEW.raw_user_meta_data->>'full_name', 'My') || ' Farm'),
      default_ts_state
    )
    ON CONFLICT (user_id) DO NOTHING;
  ELSIF requested_role = 'delivery_partner' THEN
    INSERT INTO public.delivery_partner_profiles (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  ELSE
    INSERT INTO public.buyer_profiles (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    INSERT INTO public.carts (buyer_id)
    VALUES (NEW.id)
    ON CONFLICT (buyer_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Prevent farmers/delivery partners from self-modifying verification_status
CREATE OR REPLACE FUNCTION public.guard_farmer_verification_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
      RAISE EXCEPTION 'Only administrators can modify farmer verification status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_farmer_verification
  BEFORE UPDATE ON public.farmer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_farmer_verification_fields();

-- 4. Automatically recompute product & farmer rating averages on review changes
CREATE OR REPLACE FUNCTION public.recompute_ratings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_product_id UUID;
  target_farmer_id UUID;
BEGIN
  target_product_id := COALESCE(NEW.product_id, OLD.product_id);
  target_farmer_id := COALESCE(NEW.farmer_id, OLD.farmer_id);

  UPDATE public.products p
  SET
    rating_avg = COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 2) FROM public.reviews r WHERE r.product_id = target_product_id AND r.is_approved = TRUE), 0),
    rating_count = (SELECT COUNT(*) FROM public.reviews r WHERE r.product_id = target_product_id AND r.is_approved = TRUE)
  WHERE p.id = target_product_id;

  UPDATE public.farmer_profiles f
  SET
    rating_avg = COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 2) FROM public.reviews r WHERE r.farmer_id = target_farmer_id AND r.is_approved = TRUE), 0),
    rating_count = (SELECT COUNT(*) FROM public.reviews r WHERE r.farmer_id = target_farmer_id AND r.is_approved = TRUE)
  WHERE f.id = target_farmer_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_recompute_ratings
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.recompute_ratings();

-- 5. Transaction-safe checkout function (prevents overselling & client price tampering)
CREATE OR REPLACE FUNCTION public.create_checkout_order(
  p_delivery_method TEXT,
  p_delivery_address_id UUID,
  p_payment_method TEXT,
  p_coupon_code TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_buyer_id UUID := auth.uid();
  v_cart_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_subtotal NUMERIC(12, 2) := 0;
  v_delivery_fee NUMERIC(12, 2) := 0;
  v_tax_amount NUMERIC(12, 2) := 0;
  v_discount_amount NUMERIC(12, 2) := 0;
  v_total_amount NUMERIC(12, 2) := 0;
  v_commission_rate NUMERIC(5, 2) := 2.50;
  v_farmer_count INTEGER := 0;
  v_address_snapshot JSONB := NULL;
  v_coupon RECORD;
  v_item RECORD;
  v_farmer_rec RECORD;
  v_farmer_order_id UUID;
  v_unit_price NUMERIC(12, 2);
  v_line_total NUMERIC(12, 2);
  v_tier JSONB;
  v_new_qty NUMERIC(12, 3);
BEGIN
  IF v_buyer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_cart_id FROM public.carts WHERE buyer_id = v_buyer_id;
  IF v_cart_id IS NULL THEN
    RAISE EXCEPTION 'Cart not found';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.cart_items WHERE cart_id = v_cart_id) THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  -- Snapshot delivery address when required
  IF p_delivery_method <> 'customer_pickup' THEN
    IF p_delivery_address_id IS NULL THEN
      RAISE EXCEPTION 'Delivery address is required for delivery orders';
    END IF;
    SELECT to_jsonb(a.*) INTO v_address_snapshot
    FROM public.addresses a
    WHERE a.id = p_delivery_address_id AND a.user_id = v_buyer_id;
    IF v_address_snapshot IS NULL THEN
      RAISE EXCEPTION 'Invalid delivery address';
    END IF;
  END IF;

  -- Read configured commission rate
  SELECT COALESCE((value->>'rate')::numeric, 2.50) INTO v_commission_rate
  FROM public.app_settings WHERE key = 'platform_commission';

  -- Lock all products in cart in deterministic order to prevent deadlocks and overselling
  FOR v_item IN
    SELECT ci.id AS cart_item_id, ci.quantity, p.*
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.cart_id = v_cart_id
    ORDER BY p.id
    FOR UPDATE OF p
  LOOP
    IF v_item.status <> 'active' THEN
      RAISE EXCEPTION 'Product % is no longer available', v_item.name;
    END IF;
    IF v_item.quantity < v_item.min_order_quantity THEN
      RAISE EXCEPTION 'Minimum order quantity for % is %', v_item.name, v_item.min_order_quantity;
    END IF;
    IF v_item.available_quantity < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for %. Available: %', v_item.name, v_item.available_quantity;
    END IF;

    -- Resolve server-side unit price (including bulk pricing tiers)
    v_unit_price := v_item.price;
    IF jsonb_typeof(v_item.bulk_pricing) = 'array' THEN
      FOR v_tier IN
        SELECT elem FROM jsonb_array_elements(v_item.bulk_pricing) elem
        ORDER BY (elem->>'min_qty')::numeric DESC
      LOOP
        IF v_item.quantity >= (v_tier->>'min_qty')::numeric THEN
          v_unit_price := (v_tier->>'price_per_unit')::numeric;
          EXIT;
        END IF;
      END LOOP;
    END IF;

    v_subtotal := v_subtotal + ROUND(v_unit_price * v_item.quantity, 2);
  END LOOP;

  SELECT COUNT(DISTINCT p.farmer_id) INTO v_farmer_count
  FROM public.cart_items ci
  JOIN public.products p ON p.id = ci.product_id
  WHERE ci.cart_id = v_cart_id;

  -- Server-side delivery fee calculation
  IF p_delivery_method = 'customer_pickup' OR v_subtotal >= 1000 THEN
    v_delivery_fee := 0;
  ELSIF p_delivery_method = 'delivery_partner' THEN
    v_delivery_fee := 40 * GREATEST(1, v_farmer_count);
  ELSE
    v_delivery_fee := 30 * GREATEST(1, v_farmer_count);
  END IF;

  -- Validate & apply coupon server-side
  IF p_coupon_code IS NOT NULL AND TRIM(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE UPPER(code) = UPPER(TRIM(p_coupon_code))
      AND is_active = TRUE
      AND starts_at <= NOW()
      AND (expires_at IS NULL OR expires_at >= NOW())
      AND (usage_limit IS NULL OR used_count < usage_limit)
    FOR UPDATE;

    IF v_coupon IS NOT NULL AND v_subtotal >= v_coupon.min_order_amount THEN
      IF v_coupon.discount_type = 'percentage' THEN
        v_discount_amount := ROUND((v_subtotal * v_coupon.discount_value) / 100.0, 2);
      ELSE
        v_discount_amount := v_coupon.discount_value;
      END IF;
      IF v_coupon.max_discount_amount IS NOT NULL THEN
        v_discount_amount := LEAST(v_discount_amount, v_coupon.max_discount_amount);
      END IF;
      v_discount_amount := LEAST(v_discount_amount, v_subtotal);
    END IF;
  END IF;

  v_total_amount := GREATEST(0, v_subtotal + v_delivery_fee + v_tax_amount - v_discount_amount);
  v_order_number := 'RM-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 6));

  INSERT INTO public.orders (
    order_number, buyer_id, delivery_method, delivery_address_id, delivery_address_snapshot,
    subtotal, delivery_fee, tax_amount, discount_amount, total_amount, coupon_code,
    payment_method, payment_status, status, notes
  ) VALUES (
    v_order_number, v_buyer_id, p_delivery_method, p_delivery_address_id, v_address_snapshot,
    v_subtotal, v_delivery_fee, v_tax_amount, v_discount_amount, v_total_amount,
    CASE WHEN v_discount_amount > 0 THEN UPPER(TRIM(p_coupon_code)) ELSE NULL END,
    p_payment_method,
    CASE WHEN p_payment_method = 'cod' THEN 'pending' ELSE 'pending' END,
    'order_placed',
    p_notes
  )
  RETURNING id INTO v_order_id;

  -- Create per-farmer suborders and order items, and decrement inventory atomically
  FOR v_farmer_rec IN
    SELECT DISTINCT p.farmer_id, fp.user_id AS farmer_user_id, fp.farm_address
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    JOIN public.farmer_profiles fp ON fp.id = p.farmer_id
    WHERE ci.cart_id = v_cart_id
  LOOP
    INSERT INTO public.farmer_orders (
      order_id, suborder_number, farmer_id, buyer_id, subtotal,
      commission_rate, commission_amount, farmer_net_amount, delivery_method, status
    ) VALUES (
      v_order_id,
      v_order_number || '-F' || UPPER(SUBSTRING(v_farmer_rec.farmer_id::text, 1, 4)),
      v_farmer_rec.farmer_id,
      v_buyer_id,
      0, v_commission_rate, 0, 0, p_delivery_method, 'order_placed'
    )
    RETURNING id INTO v_farmer_order_id;

    DECLARE
      v_farmer_sub NUMERIC(12, 2) := 0;
      v_comm NUMERIC(12, 2) := 0;
    BEGIN
      FOR v_item IN
        SELECT ci.quantity, p.*
        FROM public.cart_items ci
        JOIN public.products p ON p.id = ci.product_id
        WHERE ci.cart_id = v_cart_id AND p.farmer_id = v_farmer_rec.farmer_id
      LOOP
        v_unit_price := v_item.price;
        IF jsonb_typeof(v_item.bulk_pricing) = 'array' THEN
          FOR v_tier IN
            SELECT elem FROM jsonb_array_elements(v_item.bulk_pricing) elem
            ORDER BY (elem->>'min_qty')::numeric DESC
          LOOP
            IF v_item.quantity >= (v_tier->>'min_qty')::numeric THEN
              v_unit_price := (v_tier->>'price_per_unit')::numeric;
              EXIT;
            END IF;
          END LOOP;
        END IF;

        v_line_total := ROUND(v_unit_price * v_item.quantity, 2);
        v_farmer_sub := v_farmer_sub + v_line_total;

        INSERT INTO public.order_items (
          order_id, farmer_order_id, product_id, product_name_snapshot,
          unit_snapshot, unit_price, quantity, line_total
        ) VALUES (
          v_order_id, v_farmer_order_id, v_item.id, v_item.name,
          v_item.unit, v_unit_price, v_item.quantity, v_line_total
        );

        v_new_qty := v_item.available_quantity - v_item.quantity;
        UPDATE public.products
        SET
          available_quantity = v_new_qty,
          status = CASE WHEN v_new_qty <= 0 THEN 'out_of_stock' ELSE status END
        WHERE id = v_item.id;

        INSERT INTO public.inventory_transactions (
          product_id, actor_id, change_type, quantity_delta, quantity_after, reference_order_id, notes
        ) VALUES (
          v_item.id, v_buyer_id, 'order_reserved', -v_item.quantity, v_new_qty, v_order_id,
          'Reserved for order ' || v_order_number
        );
      END LOOP;

      v_comm := ROUND((v_farmer_sub * v_commission_rate) / 100.0, 2);
      UPDATE public.farmer_orders
      SET
        subtotal = v_farmer_sub,
        commission_amount = v_comm,
        farmer_net_amount = GREATEST(0, v_farmer_sub - v_comm)
      WHERE id = v_farmer_order_id;

      -- Notify farmer
      INSERT INTO public.notifications (user_id, title, body, type, data)
      VALUES (
        v_farmer_rec.farmer_user_id,
        'New Order Received',
        'You received a new order (' || v_order_number || ') worth ₹' || v_farmer_sub,
        'order',
        jsonb_build_object('order_id', v_order_id, 'farmer_order_id', v_farmer_order_id)
      );
    END;
  END LOOP;

  -- Record coupon redemption if used
  IF v_discount_amount > 0 AND v_coupon IS NOT NULL THEN
    INSERT INTO public.coupon_redemptions (coupon_id, user_id, order_id, discount_applied)
    VALUES (v_coupon.id, v_buyer_id, v_order_id, v_discount_amount);
    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
  END IF;

  -- Create initial payment record
  INSERT INTO public.payments (order_id, buyer_id, provider, amount, currency, method, status)
  VALUES (
    v_order_id,
    v_buyer_id,
    CASE WHEN p_payment_method = 'cod' THEN 'cod' ELSE 'razorpay' END,
    v_total_amount,
    'INR',
    p_payment_method,
    'pending'
  );

  -- Clear buyer cart
  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

  -- Notify buyer
  INSERT INTO public.notifications (user_id, title, body, type, data)
  VALUES (
    v_buyer_id,
    'Order Placed Successfully',
    'Your order ' || v_order_number || ' totaling ₹' || v_total_amount || ' has been placed.',
    'order',
    jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number)
  );

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total_amount,
    'payment_method', p_payment_method
  );
END;
$$;

-- ============================================================================
-- Enable Row Level Security on EVERY application table
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'states', 'districts', 'mandals', 'villages', 'profiles', 'user_roles',
    'farmer_profiles', 'buyer_profiles', 'delivery_partner_profiles', 'addresses',
    'categories', 'products', 'product_images', 'inventory_transactions',
    'carts', 'cart_items', 'wishlists', 'coupons', 'coupon_redemptions',
    'orders', 'farmer_orders', 'order_items', 'payments', 'refunds',
    'farmer_settlements', 'deliveries', 'delivery_tracking', 'reviews',
    'notifications', 'conversations', 'conversation_members', 'messages',
    'farmer_verifications', 'market_prices', 'support_tickets', 'banners',
    'app_settings', 'audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END;
$$;

-- ============================================================================
-- RLS Policies
-- ============================================================================

-- Public reference tables (read for all, write for admin only)
CREATE POLICY "Public read states" ON public.states FOR SELECT USING (TRUE);
CREATE POLICY "Admin write states" ON public.states FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read districts" ON public.districts FOR SELECT USING (TRUE);
CREATE POLICY "Admin write districts" ON public.districts FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read mandals" ON public.mandals FOR SELECT USING (TRUE);
CREATE POLICY "Admin write mandals" ON public.mandals FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read villages" ON public.villages FOR SELECT USING (TRUE);
CREATE POLICY "Admin write villages" ON public.villages FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin write categories" ON public.categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read banners" ON public.banners FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin write banners" ON public.banners FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read market_prices" ON public.market_prices FOR SELECT USING (TRUE);
CREATE POLICY "Admin write market_prices" ON public.market_prices FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read non-sensitive app_settings" ON public.app_settings FOR SELECT USING (TRUE);
CREATE POLICY "Admin write app_settings" ON public.app_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Profiles & user_roles
CREATE POLICY "Users read own profile or public farmer profile" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.user_id = profiles.id)
  );
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Only admin manages roles" ON public.user_roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Farmer profiles
CREATE POLICY "Public read farmer profiles" ON public.farmer_profiles FOR SELECT USING (TRUE);
CREATE POLICY "Farmer manages own profile" ON public.farmer_profiles
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Farmer inserts own profile" ON public.farmer_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id AND verification_status = 'pending');

-- Buyer & delivery partner profiles
CREATE POLICY "Buyer manages own profile" ON public.buyer_profiles
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Delivery partner manages own profile" ON public.delivery_partner_profiles
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Addresses
CREATE POLICY "Users manage own addresses" ON public.addresses
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Products & product images
CREATE POLICY "Public read active products" ON public.products
  FOR SELECT USING (
    status = 'active'
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = products.farmer_id AND fp.user_id = auth.uid())
  );
CREATE POLICY "Farmers manage own products" ON public.products
  FOR ALL USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = products.farmer_id AND fp.user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = products.farmer_id AND fp.user_id = auth.uid())
  );

CREATE POLICY "Public read product images" ON public.product_images FOR SELECT USING (TRUE);
CREATE POLICY "Farmers manage own product images" ON public.product_images
  FOR ALL USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.farmer_profiles fp ON fp.id = p.farmer_id
      WHERE p.id = product_images.product_id AND fp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.farmer_profiles fp ON fp.id = p.farmer_id
      WHERE p.id = product_images.product_id AND fp.user_id = auth.uid()
    )
  );

CREATE POLICY "Farmer reads own inventory transactions" ON public.inventory_transactions
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.farmer_profiles fp ON fp.id = p.farmer_id
      WHERE p.id = inventory_transactions.product_id AND fp.user_id = auth.uid()
    )
  );

-- Carts, Cart items, Wishlists
CREATE POLICY "Buyer manages own cart" ON public.carts
  FOR ALL USING (auth.uid() = buyer_id) WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Buyer manages own cart items" ON public.cart_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.buyer_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.buyer_id = auth.uid())
  );

CREATE POLICY "Buyer manages own wishlist" ON public.wishlists
  FOR ALL USING (auth.uid() = buyer_id) WITH CHECK (auth.uid() = buyer_id);

-- Coupons
CREATE POLICY "Authenticated read active coupons" ON public.coupons
  FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin manages coupons" ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Users read own coupon redemptions" ON public.coupon_redemptions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- Orders, Farmer Orders, Order Items
CREATE POLICY "Buyer reads own orders" ON public.orders
  FOR SELECT USING (auth.uid() = buyer_id OR public.is_admin());
CREATE POLICY "Admin manages orders" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Buyer or assigned farmer reads farmer_orders" ON public.farmer_orders
  FOR SELECT USING (
    auth.uid() = buyer_id
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_orders.farmer_id AND fp.user_id = auth.uid())
  );
CREATE POLICY "Assigned farmer updates own farmer_order status" ON public.farmer_orders
  FOR UPDATE USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_orders.farmer_id AND fp.user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_orders.farmer_id AND fp.user_id = auth.uid())
  );

CREATE POLICY "Buyer or assigned farmer reads order_items" ON public.order_items
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.buyer_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.farmer_orders fo
      JOIN public.farmer_profiles fp ON fp.id = fo.farmer_id
      WHERE fo.id = order_items.farmer_order_id AND fp.user_id = auth.uid()
    )
  );

-- Payments, Refunds, Settlements
CREATE POLICY "Buyer reads own payments" ON public.payments
  FOR SELECT USING (auth.uid() = buyer_id OR public.is_admin());
CREATE POLICY "Admin manages payments" ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Buyer reads own refunds" ON public.refunds
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = refunds.order_id AND o.buyer_id = auth.uid())
  );
CREATE POLICY "Buyer requests refund on own order" ON public.refunds
  FOR INSERT WITH CHECK (
    auth.uid() = requested_by
    AND EXISTS (SELECT 1 FROM public.orders o WHERE o.id = refunds.order_id AND o.buyer_id = auth.uid())
  );
CREATE POLICY "Admin manages refunds" ON public.refunds
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Farmer reads own settlements" ON public.farmer_settlements
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_settlements.farmer_id AND fp.user_id = auth.uid())
  );
CREATE POLICY "Admin manages settlements" ON public.farmer_settlements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Deliveries & Live Tracking
CREATE POLICY "Authorized parties read deliveries" ON public.deliveries
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.delivery_partner_profiles dp WHERE dp.id = deliveries.delivery_partner_id AND dp.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.farmer_orders fo WHERE fo.id = deliveries.farmer_order_id AND fo.buyer_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.farmer_orders fo
      JOIN public.farmer_profiles fp ON fp.id = fo.farmer_id
      WHERE fo.id = deliveries.farmer_order_id AND fp.user_id = auth.uid()
    )
  );
CREATE POLICY "Assigned delivery partner updates delivery" ON public.deliveries
  FOR UPDATE USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.delivery_partner_profiles dp WHERE dp.id = deliveries.delivery_partner_id AND dp.user_id = auth.uid())
  );

CREATE POLICY "Authorized parties read delivery tracking" ON public.delivery_tracking
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.deliveries d
      JOIN public.farmer_orders fo ON fo.id = d.farmer_order_id
      WHERE d.id = delivery_tracking.delivery_id
        AND d.tracking_active = TRUE
        AND (
          fo.buyer_id = auth.uid()
          OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = fo.farmer_id AND fp.user_id = auth.uid())
          OR EXISTS (SELECT 1 FROM public.delivery_partner_profiles dp WHERE dp.id = d.delivery_partner_id AND dp.user_id = auth.uid())
        )
    )
  );
CREATE POLICY "Delivery partner inserts own tracking when active" ON public.delivery_tracking
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.deliveries d
      JOIN public.delivery_partner_profiles dp ON dp.id = d.delivery_partner_id
      WHERE d.id = delivery_tracking.delivery_id
        AND dp.id = delivery_tracking.delivery_partner_id
        AND dp.user_id = auth.uid()
        AND dp.gps_tracking_consent = TRUE
        AND d.tracking_active = TRUE
    )
  );

-- Reviews
CREATE POLICY "Public read approved reviews" ON public.reviews
  FOR SELECT USING (is_approved = TRUE OR auth.uid() = buyer_id OR public.is_admin());
CREATE POLICY "Verified buyer creates review" ON public.reviews
  FOR INSERT WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "Buyer updates own review" ON public.reviews
  FOR UPDATE USING (auth.uid() = buyer_id OR public.is_admin());

-- Notifications
CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users mark own notifications read" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Conversations & Messages
CREATE POLICY "Participants read conversations" ON public.conversations
  FOR SELECT USING (public.is_conversation_member(id) OR public.is_admin());
CREATE POLICY "Authenticated users create conversations" ON public.conversations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Participants read conversation members" ON public.conversation_members
  FOR SELECT USING (public.is_conversation_member(conversation_id) OR public.is_admin());
CREATE POLICY "Authenticated add conversation members" ON public.conversation_members
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Users update own membership" ON public.conversation_members
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Participants read messages" ON public.messages
  FOR SELECT USING (public.is_conversation_member(conversation_id) OR public.is_admin());
CREATE POLICY "Participants send messages" ON public.messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_conversation_member(conversation_id));

-- Farmer Verifications (strictly private to owner + admin)
CREATE POLICY "Farmer reads own verification docs" ON public.farmer_verifications
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_verifications.farmer_id AND fp.user_id = auth.uid())
  );
CREATE POLICY "Farmer submits verification doc" ON public.farmer_verifications
  FOR INSERT WITH CHECK (
    status = 'pending'
    AND EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_verifications.farmer_id AND fp.user_id = auth.uid())
  );
CREATE POLICY "Admin reviews farmer verifications" ON public.farmer_verifications
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Support Tickets
CREATE POLICY "Users manage own support tickets" ON public.support_tickets
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Audit Logs (admin read-only)
CREATE POLICY "Admin reads audit logs" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

-- ============================================================================
-- Enable Supabase Realtime on synchronized tables
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE
      public.products,
      public.orders,
      public.farmer_orders,
      public.notifications,
      public.messages,
      public.deliveries,
      public.delivery_tracking;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;
