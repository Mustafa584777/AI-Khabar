'use client';

import firebaseConfig from '@/firebase-applet-config.json';

export const SEO_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
] as const;

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            prompt?: string;
            login_hint?: string;
            callback: (resp: GoogleTokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => GoogleTokenClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

// Public OAuth 2.0 Web Client ID for zeenaprompt.com (no client secret used on client)
const DEFAULT_GOOGLE_SEO_OAUTH_CLIENT_ID =
  '827001002424-5i8fuf6msudh3ighh3ve36ho7ps3p5cb.apps.googleusercontent.com';

// Strictly in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedSeoAccessToken: string | null = null;
let cachedTokenExpiresAt = 0;
let gsiScriptPromise: Promise<void> | null = null;

export function getGoogleOAuthClientId(): string {
  const envClientId = process.env.NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID?.trim();
  if (envClientId) return envClientId;
  return (
    DEFAULT_GOOGLE_SEO_OAUTH_CLIENT_ID ||
    (firebaseConfig as { oAuthClientId?: string }).oAuthClientId?.trim() ||
    ''
  );
}

export function getCachedSeoAccessToken(): string | null {
  if (!cachedSeoAccessToken) return null;
  if (cachedTokenExpiresAt > 0 && Date.now() > cachedTokenExpiresAt) {
    cachedSeoAccessToken = null;
    cachedTokenExpiresAt = 0;
    return null;
  }
  return cachedSeoAccessToken;
}

export function clearCachedSeoAccessToken(): void {
  cachedSeoAccessToken = null;
  cachedTokenExpiresAt = 0;
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In must run in the browser.'));
  }

  if (window.google?.accounts?.oauth2?.initTokenClient) {
    return Promise.resolve();
  }

  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gsiScriptPromise = null;
          reject(new Error('Failed to load Google Identity Services script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiScriptPromise = null;
      reject(new Error('Failed to load Google Identity Services script.'));
    };
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

/**
 * Pure client-side OAuth 2.0 popup via Google Identity Services (GIS).
 * Requests ONLY webmasters.readonly and analytics.readonly with prompt: 'select_account'.
 */
export async function signInWithGoogleForSeo(options?: {
  hint?: string;
  switchAccount?: boolean;
  clientId?: string;
}): Promise<{ accessToken: string }> {
  const clientId = options?.clientId?.trim() || getGoogleOAuthClientId();
  if (!clientId) {
    throw new Error(
      'Google OAuth Client ID is missing. Set NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID in environment.'
    );
  }

  await loadGoogleIdentityScript();

  const initTokenClient = window.google?.accounts?.oauth2?.initTokenClient;
  if (!initTokenClient) {
    throw new Error('Google Identity Services failed to initialize.');
  }

  const normalizedHint = !options?.switchAccount ? options?.hint?.trim() || '' : '';

  return new Promise<{ accessToken: string }>((resolve, reject) => {
    const tokenClient = initTokenClient({
      client_id: clientId,
      scope: SEO_OAUTH_SCOPES.join(' '),
      prompt: 'select_account',
      ...(normalizedHint ? { login_hint: normalizedHint } : {}),
      callback: (resp: GoogleTokenResponse) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(
              resp.error_description ||
                resp.error ||
                'Google did not return an access token.'
            )
          );
          return;
        }
        const expiresInMs = Math.max(300, Number(resp.expires_in) || 3500) * 1000;
        cachedSeoAccessToken = resp.access_token;
        cachedTokenExpiresAt = Date.now() + expiresInMs - 30_000;
        resolve({ accessToken: resp.access_token });
      },
      error_callback: (err) => {
        const type = err?.type || '';
        if (type === 'popup_closed') {
          reject(new Error('Google sign-in popup was closed before completion.'));
          return;
        }
        if (type === 'popup_failed_to_open') {
          reject(new Error('Browser blocked the Google sign-in pop-up. Allow pop-ups and try again.'));
          return;
        }
        reject(new Error(err?.message || 'Google sign-in could not be completed.'));
      },
    });

    tokenClient.requestAccessToken({
      prompt: 'select_account',
      ...(normalizedHint ? { hint: normalizedHint } : {}),
    });
  });
}

export async function signOutSeoGoogle(): Promise<void> {
  const token = cachedSeoAccessToken;
  clearCachedSeoAccessToken();
  if (token && typeof window !== 'undefined' && window.google?.accounts?.oauth2?.revoke) {
    await new Promise<void>((resolve) => {
      window.google!.accounts!.oauth2!.revoke!(token, () => resolve());
    });
  }
}
