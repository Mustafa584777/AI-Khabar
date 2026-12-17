export interface GoogleServiceAccountConfig {
  clientEmail: string;
  privateKey: string;
}

const SERVICE_ACCOUNT_SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
].join(' ');

let cachedToken: { accessToken: string; expiresAt: number; clientEmail: string } | null = null;

function parseServiceAccountFromEnv(): GoogleServiceAccountConfig | null {
  const rawJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const jsonText = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf-8');
      const parsed = JSON.parse(jsonText);
      if (
        parsed &&
        typeof parsed.client_email === 'string' &&
        typeof parsed.private_key === 'string' &&
        parsed.client_email.trim() &&
        parsed.private_key.trim()
      ) {
        return {
          clientEmail: parsed.client_email.trim(),
          privateKey: parsed.private_key.replace(/\\n/g, '\n').trim(),
        };
      }
    } catch {
      // Ignore malformed JSON and check individual vars below
    }
  }

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim();
  if (email && key) {
    return {
      clientEmail: email,
      privateKey: key.replace(/\\n/g, '\n').trim(),
    };
  }

  return null;
}

export function getServiceAccountStatus(): {
  configured: boolean;
  clientEmail: string | null;
} {
  const cfg = parseServiceAccountFromEnv();
  return {
    configured: Boolean(cfg),
    clientEmail: cfg ? cfg.clientEmail : null,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function strToBase64Url(str: string): string {
  return bytesToBase64Url(new TextEncoder().encode(str));
}

function pemToPkcs8Bytes(pem: string): Uint8Array {
  const base64Body = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(base64Body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function getServiceAccountAccessToken(): Promise<string | null> {
  const cfg = parseServiceAccountFromEnv();
  if (!cfg) return null;

  const nowMs = Date.now();
  if (
    cachedToken &&
    cachedToken.clientEmail === cfg.clientEmail &&
    cachedToken.expiresAt > nowMs + 60_000
  ) {
    return cachedToken.accessToken;
  }

  const iat = Math.floor(nowMs / 1000);
  const exp = iat + 3600;

  const headerSegment = strToBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSegment = strToBase64Url(
    JSON.stringify({
      iss: cfg.clientEmail,
      scope: SERVICE_ACCOUNT_SCOPES,
      aud: 'https://oauth2.googleapis.com/token',
      exp,
      iat,
    })
  );

  const unsignedJwt = `${headerSegment}.${claimSegment}`;
  const pkcs8Bytes = pemToPkcs8Bytes(cfg.privateKey);
  const pkcs8Buffer = pkcs8Bytes.buffer.slice(
    pkcs8Bytes.byteOffset,
    pkcs8Bytes.byteOffset + pkcs8Bytes.byteLength
  ) as ArrayBuffer;

  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pkcs8Buffer,
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256',
    },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(unsignedJwt)
  );
  const signatureSegment = bytesToBase64Url(new Uint8Array(signatureBuffer));
  const assertion = `${unsignedJwt}.${signatureSegment}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    throw new Error(
      tokenData?.error_description ||
        tokenData?.error ||
        `Failed to obtain Google Service Account token (${tokenRes.status})`
    );
  }

  const expiresInSec = Number(tokenData.expires_in) || 3500;
  cachedToken = {
    accessToken: String(tokenData.access_token),
    expiresAt: nowMs + expiresInSec * 1000,
    clientEmail: cfg.clientEmail,
  };

  return cachedToken.accessToken;
}
