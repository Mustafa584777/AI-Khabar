import { Category, PromptPost, SiteSettings } from '@/types/prompt';
import { hydrateCompactPosts } from './post-normalizer';

export const GITHUB_ASSETS_OWNER = 'Mustafa584777';
export const GITHUB_ASSETS_REPO = 'zeena-prompt-assets';
export const GITHUB_ASSETS_BRANCH = 'main';

export const PUBLIC_CDN_POSTS_URL = `https://cdn.jsdelivr.net/gh/${GITHUB_ASSETS_OWNER}/${GITHUB_ASSETS_REPO}@${GITHUB_ASSETS_BRANCH}/data/posts.min.json`;
export const PUBLIC_RAW_POSTS_URL = `https://raw.githubusercontent.com/${GITHUB_ASSETS_OWNER}/${GITHUB_ASSETS_REPO}/${GITHUB_ASSETS_BRANCH}/data/posts.min.json`;

export const PUBLIC_CDN_META_URL = `https://cdn.jsdelivr.net/gh/${GITHUB_ASSETS_OWNER}/${GITHUB_ASSETS_REPO}@${GITHUB_ASSETS_BRANCH}/data/site-meta.json`;
export const PUBLIC_RAW_META_URL = `https://raw.githubusercontent.com/${GITHUB_ASSETS_OWNER}/${GITHUB_ASSETS_REPO}/${GITHUB_ASSETS_BRANCH}/data/site-meta.json`;

export interface PublicSiteMetaSnapshot {
  categories?: Category[];
  tags?: string[];
  settings?: SiteSettings;
  searchQueries?: string[];
  updatedAt?: string;
  count?: number;
}

async function fetchJsonWithFallback<T>(urls: string[], fresh = false): Promise<T | null> {
  const isBrowser = typeof window !== 'undefined';
  const fetchInit: RequestInit = isBrowser
    ? { cache: fresh ? 'no-cache' : 'default', mode: 'cors' }
    : {
        ...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: 300 } }),
        headers: { Accept: 'application/json' },
      };

  for (const baseUrl of urls) {
    try {
      const url =
        fresh && baseUrl.includes('raw.githubusercontent.com')
          ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}t=${Date.now()}`
          : baseUrl;
      const signal =
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(2500)
          : undefined;
      const res = await fetch(url, { ...fetchInit, signal });
      if (!res.ok) continue;
      const data = (await res.json()) as T;
      if (data) return data;
    } catch {
      // Try next CDN/raw endpoint
    }
  }
  return null;
}

export const FALLBACK_CDN_POSTS_URL = `https://cdn.jsdelivr.net/gh/${GITHUB_ASSETS_OWNER}/AI-Khabar@main/data/posts.json`;
export const FALLBACK_RAW_POSTS_URL = `https://raw.githubusercontent.com/${GITHUB_ASSETS_OWNER}/AI-Khabar/main/data/posts.json`;

/**
 * Fetches the published prompt catalog directly from GitHub raw / jsDelivr CDN
 * (0 bytes of origin transfer and 0 KB bundled into server worker).
 * Prioritizes raw.githubusercontent.com so newly pushed prompts reflect promptly
 * instead of stalling behind stale jsDelivr @main caches.
 */
export async function fetchPublicCatalogFromCdn(options?: {
  fresh?: boolean;
}): Promise<PromptPost[] | null> {
  const fresh = Boolean(options?.fresh);
  const data = await fetchJsonWithFallback<unknown[]>(
    [
      PUBLIC_RAW_POSTS_URL,
      FALLBACK_RAW_POSTS_URL,
      PUBLIC_CDN_POSTS_URL,
      FALLBACK_CDN_POSTS_URL,
    ],
    fresh
  );
  if (!Array.isArray(data) || data.length === 0) {
    return null;
  }
  return hydrateCompactPosts(data).filter((p) => p.status === 'published');
}

/**
 * Fetches categories, tags, site settings, and top search queries directly from GitHub raw / jsDelivr CDN.
 */
export async function fetchPublicSiteMetaFromCdn(options?: {
  fresh?: boolean;
}): Promise<PublicSiteMetaSnapshot | null> {
  const fresh = Boolean(options?.fresh);
  const data = await fetchJsonWithFallback<PublicSiteMetaSnapshot>(
    [PUBLIC_RAW_META_URL, PUBLIC_CDN_META_URL],
    fresh
  );
  if (!data || typeof data !== 'object') {
    return null;
  }
  return data;
}
