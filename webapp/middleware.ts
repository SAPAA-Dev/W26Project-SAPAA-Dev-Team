import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // US 6.0.2: a personal access token has no cookie. The /api/v1 route checks the token itself.
  // The CLI file is public.
  const { pathname } = request.nextUrl
  if (pathname.startsWith('/api/v1/') && /^Bearer +sapaa_pat_/i.test(request.headers.get('authorization') ?? '')) {
    return request.method === 'GET'
      ? NextResponse.next()
      : NextResponse.json({ error: 'A token can only read data.' }, { status: 403 })
  }
  if (request.method === 'GET' && pathname === '/cli/sapaa.mjs') {
    return NextResponse.next()
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // getUser() may rotate the auth cookies onto supabaseResponse. A new response must carry
  // them too, or the browser keeps the old refresh token and the session ends.
  const withAuthCookies = (response: NextResponse) => {
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
    return response
  }

  const path = request.nextUrl.pathname
  const publicAccessTerms = request.method === 'GET' && (path === '/terms' || path === '/api/access-terms')
  // A signed-out gallery request must reach its route and get the same 401 JSON as a direct call.
  // A login redirect would hand back HTML to a client that expects JSON (issue #369 AC3).
  const publicGallery =
    request.method === 'GET' &&
    (path === '/api/user-gallery/homepage-upload' || path === '/api/user-gallery/sir-upload')

  // Allow access to login, signup, and auth pages without authentication
  if (
    !user &&
    !publicAccessTerms &&
    !publicGallery &&
    !request.nextUrl.pathname.startsWith('/login') &&
    !request.nextUrl.pathname.startsWith('/signup') &&
    !request.nextUrl.pathname.startsWith('/forgot-password') &&
    !request.nextUrl.pathname.startsWith('/reset-password') &&
    !request.nextUrl.pathname.startsWith('/auth') &&
    !request.nextUrl.pathname.startsWith('/error')
  ) {
    // Redirect unauthenticated users to login page
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return withAuthCookies(NextResponse.redirect(url))
  }

  // Keep the access gate in front of protected routes, including server actions.
  if (
    user &&
    user.app_metadata?.authenticated !== true &&
    !publicAccessTerms &&
    !['/login', '/signup', '/forgot-password', '/reset-password', '/auth', '/error'].some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
  ) {
    if (request.method === 'GET' && path === '/sites') {
      return supabaseResponse
    }
    // US 5.0.6: an unapproved OAuth applicant must reach the request form and its API route.
    // Every other protected page stays behind the approval gate.
    if (request.method === 'GET' && path === '/access-request') {
      return supabaseResponse
    }
    if (path === '/api/access-request') {
      return supabaseResponse
    }
    if (request.method === 'GET' && !path.startsWith('/api')) {
      const url = request.nextUrl.clone()
      url.pathname = '/sites'
      url.search = ''
      return withAuthCookies(NextResponse.redirect(url))
    }
    return withAuthCookies(NextResponse.json({ error: 'Your account is awaiting admin approval.' }, { status: 403 }))
  }

  if (user?.app_metadata?.authenticated === true && request.method === 'GET' && path === '/sites') {
    const url = request.nextUrl.clone()
    url.pathname = '/v2/sites'
    return withAuthCookies(NextResponse.redirect(url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
