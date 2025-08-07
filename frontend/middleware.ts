import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const locales = ['en', 'es', 'fr', 'de', 'ar', 'zh', 'ja', 'pt', 'it', 'ru'];
const defaultLocale = 'en';

function getLocale(request: NextRequest): string {
  // Check if user has a preferred locale stored in cookies
  const preferredLocale = request.cookies.get('preferred-language')?.value;
  if (preferredLocale && locales.includes(preferredLocale)) {
    return preferredLocale;
  }

  // Check Accept-Language header
  const acceptLanguage = request.headers.get('accept-language');
  if (acceptLanguage) {
    const browserLocales = acceptLanguage
      .split(',')
      .map(lang => lang.split(';')[0].split('-')[0].trim().toLowerCase());
    
    for (const browserLocale of browserLocales) {
      if (locales.includes(browserLocale)) {
        return browserLocale;
      }
    }
  }

  return defaultLocale;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Skip middleware for static assets, API routes, and files
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/static/') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  // Check if there is any supported locale in the pathname
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  // If pathname has locale, rewrite to remove locale and set header
  if (pathnameHasLocale) {
    const locale = pathname.split('/')[1];
    const pathWithoutLocale = pathname.replace(`/${locale}`, '') || '/';
    
    const url = new URL(pathWithoutLocale, request.url);
    url.search = request.nextUrl.search;
    
    const response = NextResponse.rewrite(url);
    
    // Set locale headers for components to access
    response.headers.set('x-locale', locale);
    response.cookies.set('preferred-language', locale, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });
    
    return response;
  }

  // Redirect if there is no locale
  const locale = getLocale(request);
  const url = new URL(`/${locale}${pathname}`, request.url);
  
  // Preserve search params
  url.search = request.nextUrl.search;
  
  const response = NextResponse.redirect(url);
  
  // Set locale cookie
  response.cookies.set('preferred-language', locale, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 365, // 1 year
  });
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};