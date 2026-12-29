-- Automatically grant Super Admin privileges to authorized founder emails
-- (rudraramnagesh29@gmail.com and rythumarket07@gmail.com) upon profile creation.

CREATE OR REPLACE FUNCTION public.grant_founder_super_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_super_admin_role_id UUID;
BEGIN
  IF lower(COALESCE(NEW.email, '')) IN (
    'rudraramnagesh29@gmail.com',
    'rythumarket07@gmail.com'
  ) THEN
    SELECT id INTO v_super_admin_role_id
    FROM public.admin_roles
    WHERE slug = 'super_admin'
    LIMIT 1;

    IF v_super_admin_role_id IS NOT NULL THEN
      INSERT INTO public.admin_user_roles (user_id, role_id, is_active)
      VALUES (NEW.id, v_super_admin_role_id, TRUE)
      ON CONFLICT (user_id, role_id) DO UPDATE SET is_active = TRUE;
    END IF;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_grant_founder_super_admin ON public.profiles;
CREATE TRIGGER trg_grant_founder_super_admin
AFTER INSERT OR UPDATE OF email ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.grant_founder_super_admin();

-- Also grant immediately if either founder profile already exists
INSERT INTO public.admin_user_roles (user_id, role_id, is_active)
SELECT p.id, r.id, TRUE
FROM public.profiles p
JOIN public.admin_roles r ON r.slug = 'super_admin'
WHERE lower(p.email) IN ('rudraramnagesh29@gmail.com', 'rythumarket07@gmail.com')
ON CONFLICT (user_id, role_id) DO UPDATE SET is_active = TRUE;

INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'admin'
FROM public.profiles p
WHERE lower(p.email) IN ('rudraramnagesh29@gmail.com', 'rythumarket07@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;
