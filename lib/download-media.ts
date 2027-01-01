'use client';

export interface DownloadMediaOptions {
  url: string;
  filename?: string;
  isVideo?: boolean;
  fallbackUrls?: string[];
}

export interface DownloadMediaResult {
  filename: string;
  method: 'data' | 'blob' | 'direct-fetch' | 'proxy-fetch' | 'proxy-link';
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-m4v': 'm4v',
  'video/ogg': 'ogv',
};

const EXT_REGEX = /\.(png|webp|gif|avif|jpe?g|mp4|webm|mov|m4v|ogv)(?:$|[?#])/i;

function sanitizeBaseFilename(raw: string | undefined, fallback: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/\.(png|webp|gif|avif|jpe?g|mp4|webm|mov|m4v|ogv)$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

function resolveExtension(url: string, mimeType?: string, isVideo = false): string {
  const ct = (mimeType || '').toLowerCase().split(';')[0].trim();
  if (ct && MIME_TO_EXT[ct]) {
    return MIME_TO_EXT[ct];
  }
  const pathMatch = url.toLowerCase().match(EXT_REGEX);
  if (pathMatch) {
    return pathMatch[1] === 'jpeg' ? 'jpg' : pathMatch[1];
  }
  return isVideo ? 'mp4' : 'jpg';
}

function isSameOriginUrl(rawUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  if (rawUrl.startsWith('//')) return false;
  if (rawUrl.startsWith('/')) return true;
  try {
    return new URL(rawUrl, window.location.origin).origin === window.location.origin;
  } catch {
    return false;
  }
}

function isValidMediaBlob(blob: Blob): boolean {
  if (!blob || blob.size === 0) return false;
  const ct = (blob.type || '').toLowerCase();
  if (ct.startsWith('text/html') || ct.startsWith('application/json') || ct.startsWith('text/plain')) {
    return false;
  }
  return true;
}

function triggerAnchorDownload(href: string, filename: string, revokeAfterMs?: number): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener';
  link.setAttribute('data-no-nav', 'true');
  link.style.position = 'fixed';
  link.style.left = '-9999px';
  link.style.top = '-9999px';
  link.style.opacity = '0';
  link.style.pointerEvents = 'none';
  document.body.appendChild(link);
  link.click();

  // Keep the anchor briefly so Android Chrome & iOS Safari reliably hand off the download.
  window.setTimeout(() => {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }, 1000);

  if (revokeAfterMs && href.startsWith('blob:')) {
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(href);
      } catch {
        // Ignore already-revoked object URLs.
      }
    }, revokeAfterMs);
  }
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Malformed data URL');
  }
  const header = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/^data:([^;,]+)/i);
  const mime = mimeMatch ? mimeMatch[1] : fallbackMime;

  if (/;base64/i.test(header)) {
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  return new Blob([decodeURIComponent(payload)], { type: mime });
}

function buildProxyUrl(url: string, baseName: string): string {
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return `/api/download-image?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(baseName)}&t=${encodeURIComponent(nonce)}`;
}

async function fetchAsMediaBlob(
  url: string,
  init: RequestInit
): Promise<{ blob: Blob; contentType: string }> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const contentType = res.headers.get('content-type') || '';
  const blob = await res.blob();
  const effectiveType = contentType || blob.type || '';
  if (!isValidMediaBlob(blob) || effectiveType.toLowerCase().startsWith('text/html')) {
    throw new Error('Invalid media response');
  }
  return { blob, contentType: effectiveType };
}

/**
 * Downloads an image or video reliably across repeated back-to-back clicks without page reloads.
 * Uses fetch() -> Blob -> unique ObjectURL anchors (revoked after 60s) to prevent browser
 * same-tab download throttling on mobile Chrome, iOS Safari, and desktop browsers.
 */
export async function downloadMediaFile(options: DownloadMediaOptions): Promise<DownloadMediaResult> {
  const { url, filename, isVideo = false, fallbackUrls = [] } = options;
  const trimmed = (url || '').trim();
  if (!trimmed) {
    throw new Error('Missing media URL');
  }

  const baseName = sanitizeBaseFilename(
    filename,
    isVideo ? 'zeenaprompt-video' : 'zeenaprompt-photo'
  );

  // 1. Data URL -> convert to Blob + ObjectURL
  if (trimmed.startsWith('data:')) {
    const blob = dataUrlToBlob(trimmed, isVideo ? 'video/mp4' : 'image/jpeg');
    const ext = resolveExtension(trimmed, blob.type, isVideo);
    const finalFilename = `${baseName}.${ext}`;
    const objectUrl = URL.createObjectURL(blob);
    triggerAnchorDownload(objectUrl, finalFilename, 60000);
    return { filename: finalFilename, method: 'data' };
  }

  // 2. Existing Blob URL -> trigger directly without revoking caller-owned URL
  if (trimmed.startsWith('blob:')) {
    const ext = resolveExtension(trimmed, undefined, isVideo);
    const finalFilename = `${baseName}.${ext}`;
    triggerAnchorDownload(trimmed, finalFilename);
    return { filename: finalFilename, method: 'blob' };
  }

  const candidates = Array.from(
    new Set(
      [trimmed, ...fallbackUrls.map((u) => (u || '').trim())].filter(
        (u) => Boolean(u) && !u.startsWith('data:') && !u.startsWith('blob:')
      )
    )
  );

  // 3. Try direct fetch -> Blob -> ObjectURL (zero proxy cost for local & CORS-enabled CDN assets)
  for (const candidate of candidates) {
    const sameOrigin = isSameOriginUrl(candidate);
    try {
      const fetchTarget = sameOrigin
        ? candidate
        : candidate;
      const { blob, contentType } = await fetchAsMediaBlob(fetchTarget, {
        mode: sameOrigin ? 'same-origin' : 'cors',
        credentials: sameOrigin ? 'same-origin' : 'omit',
        cache: 'no-store',
      });
      const ext = resolveExtension(candidate, contentType, isVideo);
      const finalFilename = `${baseName}.${ext}`;
      const objectUrl = URL.createObjectURL(blob);
      triggerAnchorDownload(objectUrl, finalFilename, 60000);
      return { filename: finalFilename, method: 'direct-fetch' };
    } catch {
      // Fall through to next candidate or server proxy fallback
    }
  }

  // 4. Fallback via same-origin /api/download-image proxy fetched as a Blob (unique cache-bust nonce)
  for (const candidate of candidates) {
    const proxyUrl = buildProxyUrl(candidate, baseName);
    try {
      const { blob, contentType } = await fetchAsMediaBlob(proxyUrl, {
        mode: 'same-origin',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const ext = resolveExtension(candidate, contentType, isVideo);
      const finalFilename = `${baseName}.${ext}`;
      const objectUrl = URL.createObjectURL(blob);
      triggerAnchorDownload(objectUrl, finalFilename, 60000);
      return { filename: finalFilename, method: 'proxy-fetch' };
    } catch {
      // Continue trying next candidate
    }
  }

  // 5. Final last-resort anchor download for very large streams that cannot be buffered as a Blob
  const lastResortProxyUrl = buildProxyUrl(candidates[0] || trimmed, baseName);
  const ext = resolveExtension(candidates[0] || trimmed, undefined, isVideo);
  const finalFilename = `${baseName}.${ext}`;
  triggerAnchorDownload(lastResortProxyUrl, finalFilename);
  return { filename: finalFilename, method: 'proxy-link' };
}
