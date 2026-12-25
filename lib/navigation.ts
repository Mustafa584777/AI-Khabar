'use client';

export const NAV_START_EVENT = 'zeena:navigation-start';
export const SHALLOW_POPSTATE_EVENT = 'zeena:shallow-popstate';

export interface NavigationStartDetail {
  targetUrl: string;
  label?: string;
}

export const NON_PROMPT_ROUTES = new Set([
  '',
  '/',
  '/about',
  '/admin',
  '/aesthetic-exam-motivation-poster-prompts',
  '/affiliate-disclosure',
  '/ai-face-consistency-guide',
  '/ai-policy',
  '/ai-product-photography-prompts',
  '/auth',
  '/cancellation-refund',
  '/checkout',
  '/cms-login',
  '/contact',
  '/create',
  '/dashboard',
  '/disclaimer',
  '/free-gemini-watermark-remover-online',
  '/gemini-vs-chatgpt-photo-prompts',
  '/go',
  '/indian-couple-ai-photo-prompts',
  '/notifications',
  '/pricing',
  '/privacy-policy',
  '/prompt-editor',
  '/removedor-de-marca-dagua-gemini-online',
  '/terms',
]);

export function normalizeRoutePath(rawPath: string | null | undefined): string {
  if (!rawPath) return '/';
  const withoutHashQuery = rawPath.split('?')[0].split('#')[0].trim();
  if (!withoutHashQuery || withoutHashQuery === '/') return '/';
  const withLeadingSlash = withoutHashQuery.startsWith('/') ? withoutHashQuery : `/${withoutHashQuery}`;
  return withLeadingSlash.replace(/\/+$/, '') || '/';
}

export function isNonPromptRoute(rawPath: string | null | undefined): boolean {
  const clean = normalizeRoutePath(rawPath);
  if (NON_PROMPT_ROUTES.has(clean)) return true;
  if (
    clean.startsWith('/admin/') ||
    clean.startsWith('/cms-login/') ||
    clean.startsWith('/auth/') ||
    clean.startsWith('/go/') ||
    clean.startsWith('/api/')
  ) {
    return true;
  }
  return false;
}

let activeShallowOrigin: string | null = null;
let shallowPushDepth = 0;

export function getShallowModalSession(): { origin: string | null; depth: number } {
  return { origin: activeShallowOrigin, depth: shallowPushDepth };
}

export function setShallowModalOrigin(origin: string | null, resetDepth = false): void {
  activeShallowOrigin = origin ? normalizeRoutePath(origin) : null;
  if (resetDepth || !activeShallowOrigin) {
    shallowPushDepth = 0;
  }
}

export function syncShallowModalState(state: unknown): void {
  if (state && typeof state === 'object') {
    const s = state as Record<string, unknown>;
    if (s.isShallowModal && typeof s.shallowOriginPath === 'string') {
      activeShallowOrigin = normalizeRoutePath(s.shallowOriginPath);
      shallowPushDepth =
        typeof s.shallowDepth === 'number' && s.shallowDepth >= 0 ? s.shallowDepth : 1;
      return;
    }
  }
  activeShallowOrigin = null;
  shallowPushDepth = 0;
}

const CACHED_ROUTES_STORAGE_KEY = 'zeena_cached_routes_v1';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const inMemoryCachedRoutes = new Set<string>();
let hasHydratedCachedRoutes = false;

function normalizeRouteCacheKey(url: string): string {
  const clean = normalizeInternalUrl(url);
  if (!clean) return '';
  return clean === '/' ? '/' : clean.replace(/\/+$/, '');
}

function hydrateCachedRoutes(): void {
  if (hasHydratedCachedRoutes || typeof window === 'undefined') return;
  hasHydratedCachedRoutes = true;
  try {
    const raw = localStorage.getItem(CACHED_ROUTES_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, number>;
    if (!parsed || typeof parsed !== 'object') return;
    const now = Date.now();
    let changed = false;
    for (const [key, savedAt] of Object.entries(parsed)) {
      if (typeof savedAt === 'number' && now - savedAt < CACHE_TTL_MS) {
        inMemoryCachedRoutes.add(key);
      } else {
        delete parsed[key];
        changed = true;
      }
    }
    if (changed) {
      localStorage.setItem(CACHED_ROUTES_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {}
}

/**
 * Normalizes an internal app URL to `pathname + search` (stripping origin and hash).
 * Returns an empty string for external, hash-only, or non-http(s) URLs.
 */
export function normalizeInternalUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('javascript:')
  ) {
    return '';
  }

  try {
    if (typeof window === 'undefined') {
      return trimmed.split('#')[0] || '';
    }
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.origin !== window.location.origin) {
      return '';
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return '';
  }
}

/**
 * Marks a route as completely loaded & cached after the user has visited and
 * settled on it, so subsequent visits open at 0s delay without a loading skeleton.
 */
export function markRouteCached(url: string): void {
  if (typeof window === 'undefined' || !url) return;
  hydrateCachedRoutes();

  const fullKey = normalizeRouteCacheKey(url);
  if (!fullKey) return;
  const pathOnlyKey = fullKey.split('?')[0] || '/';

  inMemoryCachedRoutes.add(fullKey);
  inMemoryCachedRoutes.add(pathOnlyKey);

  try {
    const raw = localStorage.getItem(CACHED_ROUTES_STORAGE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    map[fullKey] = now;
    map[pathOnlyKey] = now;
    localStorage.setItem(CACHED_ROUTES_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

/**
 * Returns true if the target route has already been fully loaded & cached,
 * allowing zero-delay revisits with no loading skeleton overlay.
 */
export function isRouteCached(url: string): boolean {
  if (typeof window === 'undefined' || !url) return false;
  hydrateCachedRoutes();

  const fullKey = normalizeRouteCacheKey(url);
  if (!fullKey) return false;
  const pathOnlyKey = fullKey.split('?')[0] || '/';

  return inMemoryCachedRoutes.has(fullKey) || inMemoryCachedRoutes.has(pathOnlyKey);
}

/**
 * Returns all currently cached route paths for router warmup.
 */
export function getCachedRoutesList(): string[] {
  if (typeof window === 'undefined') return [];
  hydrateCachedRoutes();
  return Array.from(inMemoryCachedRoutes);
}

/**
 * Triggers the global smart route loading skeleton on uncached navigations
 * until the target route finishes mounting and painting.
 * Cached routes bypass the skeleton completely for instant 0s transitions.
 */
export function startRouteNavigation(targetUrl: string, label?: string) {
  if (typeof window === 'undefined' || !targetUrl) return;
  const normalizedTarget = normalizeInternalUrl(targetUrl);
  if (!normalizedTarget) return;

  const currentFull = `${window.location.pathname}${window.location.search}`;
  if (normalizedTarget === currentFull) return;

  if (isRouteCached(normalizedTarget)) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<NavigationStartDetail>(NAV_START_EVENT, {
      detail: { targetUrl: normalizedTarget, label },
    })
  );
}

/**
 * Returns true when browser history is currently inside a shallow pushState prompt modal.
 */
export function isShallowModalActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(
      window.history.state &&
        typeof window.history.state === 'object' &&
        (window.history.state as Record<string, unknown>).isShallowModal
    );
  } catch {
    return false;
  }
}

/**
 * Navigates reliably to an internal route:
 * - Bypasses Next.js App Router soft navigation when leaving a shallow pushState modal (prevents silent stalls).
 * - Triggers the global loading skeleton for uncached routes.
 * - Forces a clean document navigation failsafe if soft routing stalls or bounces back to startUrl.
 */
export function navigateSafely(
  router: { push: (href: string) => void },
  targetUrl: string,
  label?: string,
  fallbackDelayMs = 1600
): void {
  if (typeof window === 'undefined') {
    router.push(targetUrl);
    return;
  }

  const normalizedTarget = normalizeInternalUrl(targetUrl);
  if (!normalizedTarget) {
    window.location.assign(targetUrl);
    return;
  }

  const startUrl = `${window.location.pathname}${window.location.search}`;
  if (normalizedTarget === startUrl) return;

  startRouteNavigation(normalizedTarget, label);

  if (isShallowModalActive() && normalizeRoutePath(normalizedTarget) !== '/') {
    window.location.assign(normalizedTarget);
    return;
  }

  try {
    router.push(normalizedTarget);
  } catch {
    window.location.assign(normalizedTarget);
    return;
  }

  window.setTimeout(() => {
    const nowUrl = `${window.location.pathname}${window.location.search}`;
    if (nowUrl === startUrl && nowUrl !== normalizedTarget) {
      window.location.assign(normalizedTarget);
    }
  }, fallbackDelayMs);
}

/**
 * Updates browser URL to a prompt slug while preserving Next.js App Router
 * internal history state and tracking shallow modal depth/origin so browser Back
 * stays cleanly in memory without triggering Next.js Flight traversals.
 */
export function pushPromptHistoryState(postId: string, slug: string, originPathOverride?: string) {
  if (typeof window === 'undefined' || !postId || !slug) return;
  try {
    const currentState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};

    const existingOrigin =
      currentState.isShallowModal && typeof currentState.shallowOriginPath === 'string'
        ? normalizeRoutePath(currentState.shallowOriginPath)
        : activeShallowOrigin;

    const resolvedOrigin =
      existingOrigin || normalizeRoutePath(originPathOverride || window.location.pathname || '/');

    const prevDepth =
      currentState.isShallowModal && typeof currentState.shallowDepth === 'number'
        ? currentState.shallowDepth
        : existingOrigin
          ? shallowPushDepth
          : 0;

    const nextDepth = prevDepth + 1;
    activeShallowOrigin = resolvedOrigin;
    shallowPushDepth = nextDepth;

    window.history.pushState(
      {
        ...currentState,
        postId,
        selectedPostId: postId,
        isPromptDetail: true,
        isShallowModal: true,
        shallowOriginPath: resolvedOrigin,
        shallowDepth: nextDepth,
      },
      '',
      `/${slug}`
    );
  } catch {}
}
