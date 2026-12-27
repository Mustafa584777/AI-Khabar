import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CANONICAL_ORIGIN = 'https://zeenaprompt.com';

const PRIVATE_PREFIXES = [
  '/api',
  '/admin',
  '/cms-login',
  '/auth',
  '/go',
  '/dashboard',
  '/checkout',
  '/notifications',
  '/blog',
  '/create',
  '/prompt-editor',
  '/pricing',
];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const rawHost =
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    request.nextUrl.hostname ||
    '';
  const cleanHost = rawHost.split(',')[0].split(':')[0].trim().toLowerCase();

  const rawProto =
    request.headers.get('x-forwarded-proto') ||
    request.nextUrl.protocol.replace(':', '') ||
    '';
  const cleanProto = rawProto.split(',')[0].trim().toLowerCase();

  const cfVisitor = request.headers.get('cf-visitor') || '';
  const isCfHttp = cfVisitor.includes('"scheme":"http"') || cfVisitor.includes('"scheme": "http"');

  const isWww = cleanHost === 'www.zeenaprompt.com';
  const isHttpApex = cleanHost === 'zeenaprompt.com' && (cleanProto === 'http' || isCfHttp);
  const isCaseMismatchAds = pathname === '/Ads.txt' || pathname === '/ADS.TXT';

  if (isWww || isHttpApex || isCaseMismatchAds) {
    const targetPath = isCaseMismatchAds ? '/ads.txt' : pathname;
    const status = request.method === 'GET' || request.method === 'HEAD' ? 301 : 308;

    if (isWww || isHttpApex) {
      const targetUrl = new URL(`${targetPath}${search}`, CANONICAL_ORIGIN);
      return NextResponse.redirect(targetUrl, status);
    }

    return NextResponse.redirect(new URL('/ads.txt', request.url), 301);
  }

  // Short-circuit exploit/legacy CMS probes before waking React SSR (slashes Worker CPU & TTFB)
  if (
    /^\/(wp-admin|wp-content|wp-includes|wp-login\.php|xmlrpc\.php|cgi-bin|\.env|\.git)/i.test(pathname) ||
    /\.(php|asp|aspx|cgi|sql|bak)$/i.test(pathname)
  ) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      },
    });
  }

  const response = NextResponse.next();

  // Enable aggressive Cloudflare Edge caching for safe public GET/HEAD pages to slash TTFB for Googlebot
  if (request.method === 'GET' || request.method === 'HEAD') {
    const isPrivate = PRIVATE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
    if (!isPrivate && !search) {
      if (pathname === '/sitemap.xml' || pathname === '/robots.txt') {
        response.headers.set('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
        response.headers.set('CDN-Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
        response.headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
      } else if (pathname === '/') {
        response.headers.set('Cache-Control', 'public, max-age=60, s-maxage=600, stale-while-revalidate=3600');
        response.headers.set('CDN-Cache-Control', 'public, max-age=600, stale-while-revalidate=3600');
        response.headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=600, stale-while-revalidate=3600');
      } else {
        response.headers.set('Cache-Control', 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400');
        response.headers.set('CDN-Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
        response.headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|images/|favicon\\.ico|logo\\.png|sw\\.js|manifest\\.webmanifest|ads\\.txt).*)',
  ],
};
