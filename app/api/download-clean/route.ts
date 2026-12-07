import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MAX_ENCODED_DATA_URL_LENGTH = 28 * 1024 * 1024; // ~20MB binary max
const DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=\r\n]+)$/i;

function sanitizeFilename(rawName: string, ext: 'png' | 'jpg'): string {
  const cleaned = rawName
    .replace(/\.(png|jpe?g|webp)$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const base = cleaned || `zeenaprompt-clean-${Date.now()}`;
  return `${base}.${ext}`;
}

export async function POST(req: NextRequest) {
  try {
    let imageData = '';
    let requestedFormat = '';
    let requestedFilename = '';

    const contentType = (req.headers.get('content-type') || '').toLowerCase();

    if (
      contentType.includes('application/x-www-form-urlencoded') ||
      contentType.includes('multipart/form-data')
    ) {
      const formData = await req.formData();
      const rawData = formData.get('imageData');
      const rawFmt = formData.get('format');
      const rawFile = formData.get('filename');
      imageData = typeof rawData === 'string' ? rawData.trim() : '';
      requestedFormat = typeof rawFmt === 'string' ? rawFmt.trim().toLowerCase() : '';
      requestedFilename = typeof rawFile === 'string' ? rawFile.trim() : '';
    } else if (contentType.includes('application/json')) {
      const body = (await req.json().catch(() => null)) as {
        imageData?: unknown;
        format?: unknown;
        filename?: unknown;
      } | null;
      imageData = typeof body?.imageData === 'string' ? body.imageData.trim() : '';
      requestedFormat = typeof body?.format === 'string' ? body.format.trim().toLowerCase() : '';
      requestedFilename = typeof body?.filename === 'string' ? body.filename.trim() : '';
    } else {
      return NextResponse.json({ error: 'Unsupported content type' }, { status: 415 });
    }

    if (!imageData) {
      return NextResponse.json({ error: 'Missing image payload' }, { status: 400 });
    }

    if (imageData.length > MAX_ENCODED_DATA_URL_LENGTH) {
      return NextResponse.json({ error: 'Image payload exceeds size limit' }, { status: 413 });
    }

    const match = imageData.match(DATA_URL_REGEX);
    if (!match) {
      return NextResponse.json({ error: 'Invalid PNG or JPEG image data' }, { status: 400 });
    }

    const detectedSubtype = match[1].toLowerCase();
    const isJpeg = requestedFormat === 'jpeg' || requestedFormat === 'jpg' || detectedSubtype === 'jpeg' || detectedSubtype === 'jpg';
    const ext: 'png' | 'jpg' = isJpeg ? 'jpg' : 'png';
    const mime = isJpeg ? 'image/jpeg' : 'image/png';

    const base64Body = match[2].replace(/\s+/g, '');
    const binaryString = atob(base64Body);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const finalFilename = sanitizeFilename(requestedFilename, ext);

    const headers = new Headers();
    headers.set('Content-Type', mime);
    headers.set(
      'Content-Disposition',
      `attachment; filename="${finalFilename}"; filename*=UTF-8''${encodeURIComponent(finalFilename)}`
    );
    headers.set('Content-Length', String(bytes.byteLength));
    headers.set('Cache-Control', 'private, no-store, max-age=0');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Content-Security-Policy', 'sandbox');

    return new NextResponse(bytes, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to prepare image download' }, { status: 500 });
  }
}
