import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const ADMIN_CACHE_COOKIE = 'rm_admin_verified';

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith('/login') || pathname.startsWith('/_next') || pathname === '/favicon.ico') {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  if (!url || !key) {
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options as Parameters<typeof response.cookies.set>[2])
        );
      },
    },
  });

  // Fast local JWT session check (avoids remote auth round-trip on every tab click)
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // If this user was already verified as admin within the last 10 minutes, skip DB round-trip.
  // Every actual data read/write is STILL strictly enforced by Supabase RLS (public.is_admin()).
  const cachedAdminId = request.cookies.get(ADMIN_CACHE_COOKIE)?.value;
  if (cachedAdminId === session.user.id) {
    return response;
  }

  const [{ data: adminRoles }, { data: legacyRoles }] = await Promise.all([
    supabase
      .from('admin_user_roles')
      .select('id')
      .eq('user_id', session.user.id)
      .eq('is_active', true)
      .limit(1),
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id)
      .eq('role', 'admin')
      .limit(1),
  ]);

  const authorized = (adminRoles?.length ?? 0) > 0 || (legacyRoles?.length ?? 0) > 0;
  if (!authorized) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('error', 'unauthorized');
    return NextResponse.redirect(loginUrl);
  }

  response.cookies.set(ADMIN_CACHE_COOKIE, session.user.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 600, // 10 minutes
    path: '/',
  });

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
