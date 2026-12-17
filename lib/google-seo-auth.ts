'use client';

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';

export const SEO_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
] as const;

// Strictly in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedSeoAccessToken: string | null = null;
let isSeoSigningIn = false;

export function getCachedSeoAccessToken(): string | null {
  return cachedSeoAccessToken;
}

export function clearCachedSeoAccessToken(): void {
  cachedSeoAccessToken = null;
}

export function initSeoGoogleAuth(
  onAuthSuccess: (user: User, accessToken: string) => void,
  onAuthMissing: () => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedSeoAccessToken) {
      onAuthSuccess(user, cachedSeoAccessToken);
    } else if (!isSeoSigningIn) {
      if (!user) {
        cachedSeoAccessToken = null;
      }
      onAuthMissing();
    }
  });
}

export async function signInWithGoogleForSeo(): Promise<{
  user: User;
  accessToken: string;
}> {
  isSeoSigningIn = true;
  try {
    const provider = new GoogleAuthProvider();
    for (const scope of SEO_OAUTH_SCOPES) {
      provider.addScope(scope);
    }
    provider.setCustomParameters({
      prompt: 'consent select_account',
      include_granted_scopes: 'true',
    });

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);

    if (!credential?.accessToken) {
      throw new Error(
        'Google did not return an API access token. Please allow pop-ups and grant Search Console & Analytics access.'
      );
    }

    cachedSeoAccessToken = credential.accessToken;
    return {
      user: result.user,
      accessToken: cachedSeoAccessToken,
    };
  } finally {
    isSeoSigningIn = false;
  }
}

export async function signOutSeoGoogle(): Promise<void> {
  cachedSeoAccessToken = null;
  try {
    await auth.signOut();
  } catch {
    // Ignore sign-out errors if session was already cleared
  }
}
