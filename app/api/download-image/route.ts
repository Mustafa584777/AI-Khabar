import { NextRequest, NextResponse } from 'next/server';
import { getOptimizedImageUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const ALLOWED_EXACT_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'raw.githubusercontent.com',
  'res.cloudinary.com',
  'images.unsplash.com',
  'plus.unsplash.com',
  'picsum.photos',
  'image.pollinations.ai',
  'pollinations.ai',
  'lh3.googleusercontent.com',
  'firebasestorage.googleapis.com',
  'zeenaprompt.com',
  'www.zeenaprompt.com',
]);

const ALLOWED_LOCAL_MEDIA_PREFIXES = ['/images/', '/assets/', '/videos/'];
const MEDIA_PATH_EXT_RE = /\.(png|webp|gif|avif|jpe?g|mp4|webm|mov|m4v|ogv)(?:$|\?)/i;

function isAllowedExternalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (ALLOWED_EXACT_HOSTS.has(host)) return true;
  if (host.endsWith('.cloudinary.com')) return true;
  if (host.endsWith('.googleusercontent.com')) return true;
  return false;
}

function isLocalDevHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
}

function isAllowedProxyTarget(parsedUrl: URL, reqOrigin: string): boolean {
  if (parsedUrl.username || parsedUrl.password) return false;

  const isSameOrigin = parsedUrl.origin === reqOrigin;
  if (isSameOrigin) {
    if (parsedUrl.protocol !== 'https:' && !(parsedUrl.protocol === 'http:' && isLocalDevHost(parsedUrl.hostname))) {
      return false;
    }
    const lowerPath = parsedUrl.pathname.toLowerCase();
    if (lowerPath.startsWith('/api/') || lowerPath.includes('..')) {
      return false;
    }
    return (
      ALLOWED_LOCAL_MEDIA_PREFIXES.some((prefix) => lowerPath.startsWith(prefix)) ||
      MEDIA_PATH_EXT_RE.test(lowerPath)
    );
  }

  if (parsedUrl.protocol !== 'https:') return false;
  return isAllowedExternalHost(parsedUrl.hostname);
}

function extensionFromContentType(contentType: string, pathname: string): string {
  const ct = contentType.toLowerCase().split(';')[0].trim();
  if (ct === 'image/png') return 'png';
  if (ct === 'image/webp') return 'webp';
  if (ct === 'image/gif') return 'gif';
  if (ct === 'image/avif') return 'avif';
  if (ct === 'image/jpeg' || ct === 'image/jpg') return 'jpg';
  if (ct === 'video/mp4') return 'mp4';
  if (ct === 'video/webm') return 'webm';
  if (ct === 'video/quicktime') return 'mov';
  if (ct === 'video/x-m4v') return 'm4v';
  if (ct === 'video/ogg') return 'ogv';

  const pathMatch = pathname.toLowerCase().match(/\.(png|webp|gif|avif|jpe?g|mp4|webm|mov|m4v|ogv)(?:$|\?)/);
  if (pathMatch) {
    return pathMatch[1] === 'jpeg' ? 'jpg' : pathMatch[1];
  }
  return 'jpg';
}

async function fetchWithValidatedRedirects(initialUrl: URL, reqOrigin: string): Promise<{ response: Response; finalUrl: URL }> {
  let currentUrl = initialUrl;
  const maxRedirects = 3;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (!isAllowedProxyTarget(currentUrl, reqOrigin)) {
      throw new Error('FORBIDDEN_TARGET');
    }

    const upstream = await fetch(currentUrl.toString(), {
      headers: {
        Accept: 'video/mp4,video/webm,video/*,image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
      },
      redirect: 'manual',
    });

    const isRedirect = upstream.status >= 300 && upstream.status < 400;
    const location = upstream.headers.get('location');
    if (isRedirect && location) {
      if (hop === maxRedirects) {
        throw new Error('TOO_MANY_REDIRECTS');
      }
      currentUrl = new URL(location, currentUrl);
      continue;
    }

    return { response: upstream, finalUrl: currentUrl };
  }

  throw new Error('TOO_MANY_REDIRECTS');
}

export async function GET(req: NextRequest) {
  try {
    const reqUrl = new URL(req.url);
    const reqOrigin = reqUrl.origin;
    const { searchParams } = reqUrl;
    const rawUrl = (searchParams.get('url') || '').trim();
    const rawFilename = (searchParams.get('filename') || 'zeenaprompt-media').trim();

    if (!rawUrl) {
      return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
    }

    if (rawUrl.startsWith('//')) {
      return NextResponse.json({ error: 'Protocol-relative URLs are not permitted' }, { status: 400 });
    }

    const resolvedUrl = getOptimizedImageUrl(rawUrl, 1200);

    let parsedUrl: URL;
    try {
      if (resolvedUrl.startsWith('/') && !resolvedUrl.startsWith('//')) {
        parsedUrl = new URL(resolvedUrl, reqOrigin);
      } else {
        parsedUrl = new URL(resolvedUrl);
      }
    } catch {
      return NextResponse.json({ error: 'Invalid media URL' }, { status: 400 });
    }

    if (parsedUrl.protocol !== 'https:' && !(parsedUrl.origin === reqOrigin && parsedUrl.protocol === 'http:' && isLocalDevHost(parsedUrl.hostname))) {
      return NextResponse.json({ error: 'Only HTTPS media URLs are supported' }, { status: 400 });
    }

    if (!isAllowedProxyTarget(parsedUrl, reqOrigin)) {
      return NextResponse.json({ error: 'Host not permitted for download proxy' }, { status: 403 });
    }

    let upstream: Response;
    let finalUrl: URL;
    try {
      const result = await fetchWithValidatedRedirects(parsedUrl, reqOrigin);
      upstream = result.response;
      finalUrl = result.finalUrl;
    } catch (err: any) {
      if (err?.message === 'FORBIDDEN_TARGET') {
        return NextResponse.json({ error: 'Host not permitted for download proxy' }, { status: 403 });
      }
      if (err?.message === 'TOO_MANY_REDIRECTS') {
        return NextResponse.json({ error: 'Too many redirects while fetching media' }, { status: 502 });
      }
      throw err;
    }

    parsedUrl = finalUrl;

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: `Failed to fetch upstream media (${upstream.status})` },
        { status: upstream.status === 404 ? 404 : 502 }
      );
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const lowerCt = contentType.toLowerCase();
    const isVideoExt = /\.(mp4|webm|mov|m4v|ogv)(?:$|\?)/i.test(parsedUrl.pathname);
    const isMediaContentType =
      lowerCt.startsWith('image/') ||
      lowerCt.startsWith('video/') ||
      lowerCt.includes('octet-stream');

    if (!isMediaContentType) {
      return NextResponse.json({ error: 'Upstream resource is not a supported image or video' }, { status: 415 });
    }

    const ext = extensionFromContentType(contentType, parsedUrl.pathname);
    const safeBase = rawFilename
      .replace(/\.(png|webp|gif|avif|jpe?g|mp4|webm|mov|m4v|ogv)$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'zeenaprompt-media';
    const finalFilename = `${safeBase}.${ext}`;

    const isVideoResult = lowerCt.startsWith('video/') || (isVideoExt && !lowerCt.startsWith('image/'));
    const fallbackMime = isVideoResult
      ? `video/${ext === 'mov' ? 'quicktime' : ext === 'm4v' ? 'x-m4v' : ext === 'ogv' ? 'ogg' : ext}`
      : `image/${ext === 'jpg' ? 'jpeg' : ext}`;

    const headers = new Headers();
    headers.set(
      'Content-Type',
      lowerCt.startsWith('image/') || lowerCt.startsWith('video/') ? contentType : fallbackMime
    );
    headers.set('Content-Disposition', `attachment; filename="${finalFilename}"; filename*=UTF-8''${encodeURIComponent(finalFilename)}`);
    headers.set('Cache-Control', 'private, no-store, max-age=0');
    headers.set('X-Content-Type-Options', 'nosniff');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) {
      headers.set('Content-Length', contentLength);
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to download media' },
      { status: 500 }
    );
  }
}
