import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CANONICAL_ORIGIN = 'https://zeenaprompt.com';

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

  return NextResponse.next();
}

export const config = {
  matcher: ['/:path*'],
};
