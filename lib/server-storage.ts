import { Category, PromptPost, SiteSettings, SearchQueryItem, PlanTier } from '@/types/prompt';
import { INITIAL_CATEGORIES, INITIAL_SETTINGS } from './site-defaults';
import { INITIAL_FEED_CATEGORIES, INITIAL_FEED_POSTS } from './initial-feed';
import { fetchPublicCatalogFromCdn } from './cdn-catalog';
import { db as firestoreDb, isFirebaseConfigured } from './firebase-db';
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from 'firebase/firestore/lite';
import { cleanTagsArray, canonicalizeTag } from './tag-utils';
import { uploadImageToCloudinary } from './cloudinary-server';
import {
  uploadImageToGitHubAssets,
  resolveGitHubAssetsConfig,
  extractCloudinaryAssetPath,
  fetchPostsJsonFromGitHub,
} from './github-assets-server';
import { PLAN_CONFIGS } from './plans';
import {
  dedupeAndAssignUniqueSlugs,
  findPostBySlugOrId,
  getPromptSlug,
  resolveUniquePromptSlug,
  slugify,
} from './utils';
import { compactPostsForJson, hydrateCompactPosts } from './post-normalizer';
import { isVideoPrompt } from './post-visibility';
import fs from 'fs';
import path from 'path';
import os from 'os';

const DATA_DIR = path.join(process.cwd(), 'data');
const POSTS_FILE = path.join(DATA_DIR, 'posts.json');
const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const TAGS_FILE = path.join(DATA_DIR, 'tags.json');
const SEARCH_QUERIES_FILE = path.join(DATA_DIR, 'search_queries.json');
const SUBSCRIPTIONS_FILE = path.join(DATA_DIR, 'subscriptions.json');
const USER_PROFILES_FILE = path.join(DATA_DIR, 'users.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const DELETED_POSTS_FILE = path.join(DATA_DIR, 'deleted_posts.json');
const MEDIA_REDIRECTS_FILE = path.join(DATA_DIR, 'media-redirects.json');
const INITIAL_FEED_FILE = path.join(DATA_DIR, 'initial-feed.json');
const PENDING_EDITS_TEMP_FILE = path.join(os.tmpdir(), 'zeena-pending-post-edits.json');

const DEFAULT_TAGS = [
  'Portrait', '35mm', 'Cinematic', 'Street Photography', 'Fashion',
  'Monochrome', 'Tokyo', 'Cyberpunk', 'Studio Ghibli', 'Japandi',
  'Architecture', '3D Render', 'Pixar', 'Underwater', 'Logo', 'Minimalist'
];

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('Failed to create data directory:', err);
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
  }
  return fallback;
}

function writeJsonFile<T>(filePath: string, data: T): void {
  try {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

let memoryDeletedIds: Set<string> | null = null;

function getDeletedPostIds(): Set<string> {
  if (memoryDeletedIds) return memoryDeletedIds;
  const localList = readJsonFile<string[]>(DELETED_POSTS_FILE, []);
  const set = new Set<string>(Array.isArray(localList) ? localList : []);
  memoryDeletedIds = set;
  return set;
}

function recordDeletedPostIds(ids: string[]): void {
  const current = getDeletedPostIds();
  ids.forEach((id) => {
    if (id) current.add(id);
  });
  memoryDeletedIds = current;
  const list = Array.from(current);
  writeJsonFile(DELETED_POSTS_FILE, list);
}

function unrecordDeletedPostId(id: string): void {
  const current = getDeletedPostIds();
  if (current.has(id)) {
    current.delete(id);
    memoryDeletedIds = current;
    const list = Array.from(current);
    writeJsonFile(DELETED_POSTS_FILE, list);
  }
}

// Helper to remove any undefined fields before sending to Firestore
function cleanForFirestore<T = any>(obj: any): T {
  if (obj === null || obj === undefined) return null as any;
  if (Array.isArray(obj)) return obj.map((item) => cleanForFirestore(item)) as any;
  if (typeof obj === 'object') {
    const res: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        res[k] = cleanForFirestore(v);
      }
    }
    return res as any;
  }
  return obj;
}

// In-memory runtime cache with stale-while-revalidate remote sync
let memoryPosts: PromptPost[] | null = null;
let memoryPostsTimestamp = 0;
let memoryPostsBySlug = new Map<string, PromptPost>();
let memoryPostsById = new Map<string, PromptPost>();
let cachedLocalPosts: PromptPost[] | null = null;
let cachedLocalPostsMtime = -1;
let lastRemoteMissSyncAt = 0;
const POSTS_CACHE_TTL = 15 * 60 * 1000; // 15 minutes (non-blocking SWR when cache already populated)
const REMOTE_MISS_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes cooldown so 404 bot probes never stall SSR
let memoryRecentEdits: Record<string, PromptPost> = {};
let inflightRemoteMerge: Promise<PromptPost[]> | null = null;
let inflightForceRemoteMerge: Promise<PromptPost[]> | null = null;

function setMemoryPosts(list: PromptPost[]): void {
  memoryPosts = list;
  memoryPostsTimestamp = Date.now();
  const bySlug = new Map<string, PromptPost>();
  const byId = new Map<string, PromptPost>();
  for (const p of list) {
    if (!p) continue;
    if (p.id) byId.set(p.id, p);
    const s = getPromptSlug(p);
    if (s) bySlug.set(s.toLowerCase(), p);
    if (p.slug) bySlug.set(String(p.slug).toLowerCase(), p);
  }
  memoryPostsBySlug = bySlug;
  memoryPostsById = byId;
}

function getLocalPostsCached(): PromptPost[] {
  try {
    if (fs.existsSync(POSTS_FILE)) {
      const mtime = fs.statSync(POSTS_FILE).mtimeMs;
      if (cachedLocalPosts && cachedLocalPosts.length > 0 && cachedLocalPostsMtime === mtime) {
        return cachedLocalPosts;
      }
      const parsed = hydrateCompactPosts(readJsonFile<unknown[]>(POSTS_FILE, []));
      if (parsed.length > 0) {
        cachedLocalPosts = parsed;
        cachedLocalPostsMtime = mtime;
        return parsed;
      }
    }
  } catch {
    if (cachedLocalPosts && cachedLocalPosts.length > 0) return cachedLocalPosts;
  }
  return [];
}

function isLikelyAssetProbe(target: string): boolean {
  if (!target || target.length > 200) return true;
  if (/\.(php|asp|aspx|env|git|xml|json|txt|map|ico|png|jpg|jpeg|webp|gif|svg|css|js|woff2?|ttf|eot|zip|sql|bak)$/i.test(target)) {
    return true;
  }
  return /^(_next|wp-admin|wp-content|wp-includes|xmlrpc|cgi-bin)/i.test(target);
}

function readPendingEditsTemp(): Record<string, PromptPost> {
  try {
    if (fs.existsSync(PENDING_EDITS_TEMP_FILE)) {
      const raw = fs.readFileSync(PENDING_EDITS_TEMP_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, PromptPost>;
      }
    }
  } catch {}
  return {};
}

function writePendingEditsTemp(edits: Record<string, PromptPost>): void {
  try {
    fs.writeFileSync(PENDING_EDITS_TEMP_FILE, JSON.stringify(edits), 'utf-8');
  } catch {}
}

function getPostVersionTime(p?: PromptPost | null): number {
  if (!p) return 0;
  const t = new Date(p.updatedAt || p.publishedAt || p.createdAt || 0).getTime();
  return Number.isFinite(t) ? t : 0;
}

function mergePostListsPreferNewest(sources: PromptPost[][]): PromptPost[] {
  const deletedIds = getDeletedPostIds();
  const byId = new Map<string, PromptPost>();

  for (const list of sources) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      if (!raw || !raw.id || deletedIds.has(raw.id)) continue;
      const existing = byId.get(raw.id);
      if (!existing) {
        byId.set(raw.id, raw);
        continue;
      }
      const existingTime = getPostVersionTime(existing);
      const incomingTime = getPostVersionTime(raw);
      if (incomingTime > existingTime) {
        byId.set(raw.id, raw);
      } else if (incomingTime === existingTime) {
        // When timestamps match, prefer entries already pointing to an immutable GitHub commit SHA CDN URL
        const hasSha = (u?: string) => Boolean(u && /@[a-f0-9]{40}\//i.test(u));
        if (hasSha(raw.imageUrl) && !hasSha(existing.imageUrl)) {
          byId.set(raw.id, raw);
        }
      }
    }
  }

  return Array.from(byId.values());
}

async function readRecentPostEditsOverlay(includeRemoteFirestore = false): Promise<{
  edits: Record<string, PromptPost>;
  deletedIds: string[];
}> {
  let remoteEdits: Record<string, PromptPost> = {};
  let remoteDeletedIds: string[] = [];

  if (includeRemoteFirestore && isFirebaseConfigured()) {
    try {
      const snap = await Promise.race([
        getDoc(doc(firestoreDb, 'settings', 'recent_post_edits')),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1800)),
      ]);
      if (snap && snap.exists()) {
        const data = snap.data() as {
          edits?: Record<string, PromptPost>;
          deletedIds?: string[];
        };
        if (data?.edits && typeof data.edits === 'object') {
          remoteEdits = data.edits;
        }
        if (Array.isArray(data?.deletedIds)) {
          remoteDeletedIds = data.deletedIds.filter(Boolean);
        }
      }
    } catch {}
  }

  const localOverlay: Record<string, PromptPost> = {
    ...remoteEdits,
    ...readPendingEditsTemp(),
    ...memoryRecentEdits,
  };
  const mergedDeleted = Array.from(new Set([...remoteDeletedIds, ...Array.from(getDeletedPostIds())]));
  return { edits: localOverlay, deletedIds: mergedDeleted };
}

async function recordRecentPostEditOverlay(post: PromptPost): Promise<void> {
  if (!post || !post.id) return;
  const diskTemp = readPendingEditsTemp();
  const mergedLocal = { ...diskTemp, ...memoryRecentEdits, [post.id]: post };

  const cappedLocal = Object.fromEntries(
    Object.entries(mergedLocal)
      .sort((a, b) => getPostVersionTime(b[1]) - getPostVersionTime(a[1]))
      .slice(0, 80)
  );
  memoryRecentEdits = cappedLocal;
  writePendingEditsTemp(cappedLocal);

  if (isFirebaseConfigured()) {
    try {
      let existingRemote: Record<string, PromptPost> = {};
      const snap = await getDoc(doc(firestoreDb, 'settings', 'recent_post_edits')).catch(() => null);
      if (snap && snap.exists()) {
        const data = snap.data() as { edits?: Record<string, PromptPost> };
        if (data?.edits && typeof data.edits === 'object') {
          existingRemote = data.edits;
        }
      }
      const nextRemote = Object.fromEntries(
        Object.entries({ ...existingRemote, [post.id]: cleanForFirestore(post) })
          .sort((a, b) => getPostVersionTime(b[1]) - getPostVersionTime(a[1]))
          .slice(0, 20)
      );
      await setDoc(
        doc(firestoreDb, 'settings', 'recent_post_edits'),
        {
          edits: nextRemote,
          deletedIds: Array.from(getDeletedPostIds()).slice(-50),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {}
  }
}

function matchPostBySlugOrId(posts: PromptPost[], rawTarget: string): PromptPost | undefined {
  return findPostBySlugOrId(posts, rawTarget);
}

let memoryCategories: Category[] | null = null;
let memorySettings: SiteSettings | null = null;
let memoryTags: string[] | null = null;
let memorySearchQueries: SearchQueryItem[] | null = null;

export const ServerStorage = {
  clearMemoryCache: (): void => {
    memoryPosts = null;
    memoryPostsTimestamp = 0;
    memoryPostsBySlug = new Map();
    memoryPostsById = new Map();
    cachedLocalPosts = null;
    cachedLocalPostsMtime = -1;
    lastRemoteMissSyncAt = 0;
    memoryCategories = null;
    memorySettings = null;
    memoryTags = null;
    memorySearchQueries = null;
    memoryDeletedIds = null;
  },

  deduplicatePosts: (posts: PromptPost[]): PromptPost[] => {
    const deletedIds = getDeletedPostIds();
    const map = new Map<string, PromptPost>();

    const sorted = [...posts].sort((a, b) => {
      const tDiff = getPostVersionTime(b) - getPostVersionTime(a);
      if (tDiff !== 0) return tDiff;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    for (const p of sorted) {
      if (!p || !p.id || deletedIds.has(p.id)) continue;
      if (map.has(p.id)) continue;

      map.set(p.id, {
        ...p,
        tags: cleanTagsArray(p.tags || []),
      });
    }

    const withUniqueSlugs = dedupeAndAssignUniqueSlugs(Array.from(map.values()));

    return withUniqueSlugs.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  },

  mergePostsWithSources: async (options?: {
    forceRemote?: boolean;
    includeCollectionScanFallback?: boolean;
  }): Promise<PromptPost[]> => {
    const forceRemote = Boolean(options?.forceRemote);
    if (forceRemote && inflightForceRemoteMerge) {
      return inflightForceRemoteMerge;
    }
    if (!forceRemote && inflightRemoteMerge) {
      return inflightRemoteMerge;
    }

    const runMerge = async (): Promise<PromptPost[]> => {
      const localPosts = getLocalPostsCached();
      const sources: PromptPost[][] = [];
      if (localPosts.length > 0) {
        sources.push(localPosts);
      }

      if (memoryPosts && memoryPosts.length > 0) {
        sources.push(memoryPosts);
      }

      const recentEditsList = Object.values({
        ...readPendingEditsTemp(),
        ...memoryRecentEdits,
      });
      if (recentEditsList.length > 0) {
        sources.push(recentEditsList);
      }

      const cacheExpired = !memoryPosts || Date.now() - memoryPostsTimestamp > POSTS_CACHE_TTL;
      // Fast non-blocking SSR: only wait for remote GitHub/CDN when forced OR when we have zero local posts!
      if (forceRemote || localPosts.length === 0) {
        const [githubPosts, cdnPosts, overlay] = await Promise.all([
          fetchPostsJsonFromGitHub().catch(() => null),
          fetchPublicCatalogFromCdn({ fresh: forceRemote }).catch(() => null),
          readRecentPostEditsOverlay(forceRemote).catch(
            () => ({ edits: {} as Record<string, PromptPost>, deletedIds: [] as string[] })
          ),
        ]);

        if (Array.isArray(cdnPosts) && cdnPosts.length > 0) {
          sources.push(cdnPosts);
        }

        if (Array.isArray(githubPosts) && githubPosts.length > 0) {
          sources.push(githubPosts);
        }

        if (overlay.deletedIds.length > 0) {
          const delSet = getDeletedPostIds();
          overlay.deletedIds.forEach((id) => delSet.add(id));
        }

        const overlayPosts = Object.values(overlay.edits || {}) as PromptPost[];
        if (overlayPosts.length > 0) {
          sources.push(overlayPosts);
        }
      } else if (cacheExpired) {
        // Trigger background refresh without stalling the current crawl/page response
        void Promise.all([
          fetchPublicCatalogFromCdn({ fresh: false }).catch(() => null),
          readRecentPostEditsOverlay(false).catch(
            () => ({ edits: {} as Record<string, PromptPost>, deletedIds: [] as string[] })
          ),
        ]).then(([cdnPosts, overlay]) => {
          const bgSources: PromptPost[][] = [];
          if (memoryPosts && memoryPosts.length > 0) bgSources.push(memoryPosts);
          if (Array.isArray(cdnPosts) && cdnPosts.length > 0) bgSources.push(cdnPosts);
          const overlayPosts = Object.values(overlay?.edits || {}) as PromptPost[];
          if (overlayPosts.length > 0) bgSources.push(overlayPosts);
          if (bgSources.length > 0) {
            setMemoryPosts(ServerStorage.deduplicatePosts(mergePostListsPreferNewest(bgSources)));
          }
        }).catch(() => {});
      }

      const merged = ServerStorage.deduplicatePosts(mergePostListsPreferNewest(sources));
      setMemoryPosts(merged);
      return merged;
    };

    const promise = runMerge().finally(() => {
      if (forceRemote) {
        inflightForceRemoteMerge = null;
      } else {
        inflightRemoteMerge = null;
      }
    });

    if (forceRemote) {
      inflightForceRemoteMerge = promise;
    } else {
      inflightRemoteMerge = promise;
    }
    return promise;
  },

  syncDatabaseToLocalPosts: async (): Promise<{ count: number; posts: PromptPost[] }> => {
    const merged = await ServerStorage.mergePostsWithSources({
      forceRemote: true,
    });
    const cleaned = ServerStorage.applyReconciledPosts(merged, { writeLocalJson: true });
    return { count: cleaned.length, posts: cleaned };
  },

  applyReconciledPosts: (
    posts: PromptPost[],
    options?: { writeLocalJson?: boolean }
  ): PromptPost[] => {
    const cleaned = ServerStorage.deduplicatePosts(posts);
    setMemoryPosts(cleaned);
    for (const p of cleaned) {
      if (p?.id && memoryRecentEdits[p.id]) {
        const currentTime = getPostVersionTime(p);
        const editTime = getPostVersionTime(memoryRecentEdits[p.id]);
        if (currentTime >= editTime) {
          memoryRecentEdits[p.id] = p;
        }
      }
    }
    if (options?.writeLocalJson === true) {
      writeJsonFile(POSTS_FILE, compactPostsForJson(cleaned));
      const nextInitialFeed = cleaned
        .filter((p) => p.status === 'published')
        .sort(
          (a, b) =>
            new Date(b.publishedAt || b.createdAt || 0).getTime() -
            new Date(a.publishedAt || a.createdAt || 0).getTime()
        )
        .slice(0, 16);
      writeJsonFile(
        INITIAL_FEED_FILE,
        compactPostsForJson(nextInitialFeed, { omitPublishedStatus: true })
      );
      writePendingEditsTemp({});
    }
    return cleaned;
  },

  getStaticPosts: async (): Promise<PromptPost[]> => {
    if (memoryPosts && memoryPosts.length > 0) {
      if (Date.now() - memoryPostsTimestamp >= POSTS_CACHE_TTL && !inflightRemoteMerge) {
        void ServerStorage.mergePostsWithSources({ forceRemote: false }).catch(() => {});
      }
      return memoryPosts;
    }
    return ServerStorage.mergePostsWithSources({ forceRemote: false });
  },

  getAdminCatalogPosts: async (): Promise<PromptPost[]> => {
    return ServerStorage.mergePostsWithSources({
      forceRemote: true,
    });
  },

  // Backward-compatible alias (loads strictly from posts.json / GitHub, no Firebase)
  getFirebasePosts: async (): Promise<PromptPost[]> => {
    return ServerStorage.getAdminCatalogPosts();
  },

  getAllPosts: async (includeDrafts = false, forceFreshJson = false): Promise<PromptPost[]> => {
    if (forceFreshJson) {
      const catalogPosts = await ServerStorage.getAdminCatalogPosts();
      return includeDrafts ? catalogPosts : catalogPosts.filter((p) => p.status === 'published');
    }

    const staticPosts = await ServerStorage.getStaticPosts();
    return includeDrafts ? staticPosts : staticPosts.filter((p) => p.status === 'published');
  },

  getHomepagePosts: async (): Promise<PromptPost[]> => {
    if (memoryPosts && memoryPosts.length > 0 && Date.now() - memoryPostsTimestamp < POSTS_CACHE_TTL) {
      return memoryPosts.filter((p) => p.status === 'published');
    }

    const recentLocal = Object.values({
      ...readPendingEditsTemp(),
      ...memoryRecentEdits,
    });
    const localPosts = getLocalPostsCached();
    if (localPosts.length > 0) {
      const base = recentLocal.length > 0
        ? ServerStorage.deduplicatePosts(mergePostListsPreferNewest([localPosts, recentLocal]))
        : localPosts;
      setMemoryPosts(base);
      return base.filter((p) => p.status === 'published');
    }

    // Edge / Cloudflare Worker cold start fast path: avoid parsing 1.5MB full catalog inside 10ms CPU limit
    let overlayEdits: PromptPost[] = [];
    let deletedIds: string[] = [];
    try {
      const overlay = await Promise.race([
        readRecentPostEditsOverlay(true),
        new Promise<{ edits: Record<string, PromptPost>; deletedIds: string[] }>((resolve) =>
          setTimeout(() => resolve({ edits: {}, deletedIds: [] }), 450)
        ),
      ]);
      overlayEdits = Object.values(overlay.edits || {}) as PromptPost[];
      deletedIds = overlay.deletedIds || [];
    } catch {}

    const deletedSet = new Set(deletedIds);
    const mergedMap = new Map<string, PromptPost>();
    for (const p of INITIAL_FEED_POSTS) {
      if (p?.id && !deletedSet.has(p.id)) mergedMap.set(p.id, p);
    }
    for (const p of overlayEdits) {
      if (p?.id && !deletedSet.has(p.id)) mergedMap.set(p.id, p);
    }
    return Array.from(mergedMap.values()).filter((p) => p.status === 'published');
  },

  getPostBySlug: async (slug: string): Promise<PromptPost | undefined> => {
    const cleanTarget = (slug || '').trim();
    if (!cleanTarget || isLikelyAssetProbe(cleanTarget)) {
      return undefined;
    }

    const posts = await ServerStorage.getStaticPosts();
    const fastKey = cleanTarget.toLowerCase();
    const fastMatch =
      memoryPostsBySlug.get(fastKey) ||
      memoryPostsById.get(cleanTarget) ||
      matchPostBySlugOrId(posts, cleanTarget);
    if (fastMatch && fastMatch.status === 'published') {
      return fastMatch;
    }

    // Cooldown-guarded remote miss check so 404 bot probes never hammer GitHub/Firestore
    if (Date.now() - lastRemoteMissSyncAt < REMOTE_MISS_COOLDOWN_MS) {
      return fastMatch;
    }
    lastRemoteMissSyncAt = Date.now();
    const freshPosts = await ServerStorage.mergePostsWithSources({ forceRemote: true });
    return (
      memoryPostsBySlug.get(fastKey) ||
      memoryPostsById.get(cleanTarget) ||
      matchPostBySlugOrId(freshPosts, cleanTarget) ||
      fastMatch
    );
  },

  getPostById: async (id: string): Promise<PromptPost | undefined> => {
    const cleanId = (id || '').trim();
    if (!cleanId || isLikelyAssetProbe(cleanId)) {
      return undefined;
    }

    const posts = await ServerStorage.getStaticPosts();
    const fastMatch =
      memoryPostsById.get(cleanId) ||
      memoryPostsBySlug.get(cleanId.toLowerCase()) ||
      posts.find((p) => p.id === cleanId) ||
      matchPostBySlugOrId(posts, cleanId);
    if (fastMatch) {
      return fastMatch;
    }

    if (Date.now() - lastRemoteMissSyncAt < REMOTE_MISS_COOLDOWN_MS) {
      return undefined;
    }
    lastRemoteMissSyncAt = Date.now();
    const freshPosts = await ServerStorage.mergePostsWithSources({ forceRemote: true });
    return (
      memoryPostsById.get(cleanId) ||
      freshPosts.find((p) => p.id === cleanId) ||
      matchPostBySlugOrId(freshPosts, cleanId)
    );
  },

  savePost: async (post: PromptPost, token?: string): Promise<PromptPost> => {
    const now = new Date().toISOString();
    const safeTitle = post.title?.trim() || 'Untitled Prompt';

    const posts = await ServerStorage.mergePostsWithSources({ forceRemote: true });
    const existing = post.id ? posts.find((p) => p.id === post.id) : undefined;

    const id = existing?.id || post.id || `prompt-${Date.now()}`;
    const baseSlugInput =
      post.slug && post.slug.trim()
        ? post.slug
        : existing?.slug && existing.slug.trim()
          ? existing.slug
          : safeTitle;
    const autoSlug = resolveUniquePromptSlug(baseSlugInput, posts, id);

    // Sync imageFileName / videoFileName if numbered suffix was added to avoid file collisions
    const rawBaseSlug = slugify(safeTitle);
    const resolvedImageFileName = (() => {
      const candidate = post.imageFileName || existing?.imageFileName;
      if (!candidate) return `${autoSlug}.webp`;
      if (rawBaseSlug && autoSlug !== rawBaseSlug && candidate === `${rawBaseSlug}.webp`) {
        return `${autoSlug}.webp`;
      }
      return candidate;
    })();

    const isPremium = Boolean(
      post.isPremium !== undefined
        ? post.isPremium
        : post.parameters?.isPremium ?? existing?.isPremium ?? existing?.parameters?.isPremium
    );

    const mergedParameters = {
      ...(existing?.parameters || {}),
      ...(post.parameters || {}),
      isPremium,
    };

    const defaultViews =
      post.viewsCount !== undefined ? post.viewsCount : (existing?.viewsCount ?? Math.floor(Math.random() * 50) + 10);
    const defaultCopies =
      post.copiesCount !== undefined ? post.copiesCount : (existing?.copiesCount ?? Math.floor(Math.random() * 20) + 2);
    const defaultLikes =
      post.likesCount !== undefined ? post.likesCount : (existing?.likesCount ?? Math.floor(Math.random() * 15) + 1);

    const resolvedStatus: PromptPost['status'] =
      post.status === 'trash'
        ? 'trash'
        : post.status === 'draft'
          ? 'draft'
          : post.status === 'scheduled'
            ? 'scheduled'
            : 'published';

    const isVideo = isVideoPrompt({ ...existing, ...post });
    const resolvedImageUrl =
      post.imageUrl !== undefined
        ? post.imageUrl
        : existing?.imageUrl !== undefined
          ? existing.imageUrl
          : isVideo
            ? ''
            : 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe';

    const savedPost: PromptPost = {
      ...existing,
      ...post,
      id,
      title: safeTitle,
      slug: autoSlug,
      mediaType: isVideo ? 'video' : 'image',
      status: resolvedStatus,
      promptText: post.promptText || existing?.promptText || '',
      negativePrompt: post.negativePrompt || existing?.negativePrompt,
      category: post.category || existing?.category || 'General',
      aiTool: post.preferredAi || post.aiTool || existing?.aiTool || 'ChatGPT',
      imageUrl: resolvedImageUrl,
      imageAlt: post.imageAlt || existing?.imageAlt || safeTitle,
      imageFileName: resolvedImageFileName,
      imageWidth: post.imageWidth || existing?.imageWidth,
      imageHeight: post.imageHeight || existing?.imageHeight,
      videoUrl: post.videoUrl !== undefined ? post.videoUrl : existing?.videoUrl,
      videoFileName: post.videoFileName !== undefined ? post.videoFileName : existing?.videoFileName,
      additionalImages: Array.isArray(post.additionalImages) ? post.additionalImages : (existing?.additionalImages || []),
      isPremium,
      parameters: mergedParameters,
      tags: cleanTagsArray(post.tags || existing?.tags || ['AI Prompt']),
      author: post.author || existing?.author || {
        name: 'tool.reelz',
        avatar: '/logo.png',
        role: 'Author',
      },
      createdAt: existing?.createdAt || post.createdAt || now,
      updatedAt: now,
      publishedAt: resolvedStatus === 'published' ? post.publishedAt || existing?.publishedAt || now : existing?.publishedAt,
      viewsCount: defaultViews,
      copiesCount: defaultCopies,
      likesCount: defaultLikes,
      bookmarksCount: post.bookmarksCount !== undefined ? post.bookmarksCount : (existing?.bookmarksCount || 0),
    };

    if (resolvedStatus === 'trash') {
      savedPost.deletedAt = post.deletedAt || existing?.deletedAt || now;
      savedPost.previousStatus =
        post.previousStatus ||
        (existing?.status && existing.status !== 'trash' ? existing.status : 'published');
    } else {
      delete savedPost.deletedAt;
      delete savedPost.previousStatus;
    }

    const uploadDataUriToCloud = async (
      dataUri: string,
      publicIdSlug: string,
      folderOverride?: string
    ): Promise<{ url: string; width?: number; height?: number }> => {
      const isImageUri = dataUri.startsWith('data:image/');
      const isVideoUri = dataUri.startsWith('data:video/');
      if (!isImageUri && !isVideoUri) {
        return { url: dataUri };
      }

      const targetFolder = folderOverride || (isVideoUri ? 'videos' : 'prompts');
      const ghCfg = resolveGitHubAssetsConfig();
      if (ghCfg.isConfigured) {
        const ghRes = await uploadImageToGitHubAssets(dataUri, {
          folder: targetFolder,
          publicId: publicIdSlug,
        });
        if (ghRes.success && ghRes.url) {
          return { url: ghRes.url };
        }
        throw new Error(ghRes.error || `GitHub media upload failed for ${publicIdSlug}`);
      }

      if (isImageUri) {
        try {
          const clRes = await uploadImageToCloudinary(dataUri, {
            folder: targetFolder,
            publicId: publicIdSlug,
          });
          if (clRes.success && clRes.url) {
            return {
              url: clRes.url,
              width: clRes.width,
              height: clRes.height,
            };
          }
        } catch (uploadErr) {
          console.warn('ServerStorage Cloudinary auto-upload fallback:', uploadErr);
        }

        try {
          const match = dataUri.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
          if (match) {
            const safeId = publicIdSlug.replace(/[^a-zA-Z0-9_-]/g, '_');
            let ext = match[1] === 'jpeg' ? 'jpg' : match[1];
            if (ext.includes('webp')) ext = 'webp';
            const promptsDir = path.join(process.cwd(), 'public', 'images', 'prompts');
            if (!fs.existsSync(promptsDir)) {
              fs.mkdirSync(promptsDir, { recursive: true });
            }
            const filename = `${safeId}.${ext}`;
            const filePath = path.join(promptsDir, filename);
            const buffer = Buffer.from(match[2], 'base64');
            fs.writeFileSync(filePath, buffer);
            return { url: `/images/prompts/${filename}` };
          }
        } catch (localFileErr) {
          console.error('Failed to save static prompt image:', localFileErr);
        }
      }

      return { url: dataUri };
    };

    // Auto-upload cover image / video poster if still base64 data URI
    if (savedPost.imageUrl && savedPost.imageUrl.startsWith('data:image/')) {
      const uploadedCover = await uploadDataUriToCloud(
        savedPost.imageUrl,
        isVideo ? `${savedPost.slug || savedPost.id}-poster` : savedPost.slug || savedPost.id,
        isVideo ? 'videos' : 'prompts'
      );
      savedPost.imageUrl = uploadedCover.url;
      if (uploadedCover.width && uploadedCover.height) {
        savedPost.imageWidth = uploadedCover.width;
        savedPost.imageHeight = uploadedCover.height;
      }
    }

    // Auto-upload video file if still base64 data URI
    if (savedPost.videoUrl && savedPost.videoUrl.startsWith('data:video/')) {
      const uploadedVideo = await uploadDataUriToCloud(
        savedPost.videoUrl,
        savedPost.slug || savedPost.id,
        'videos'
      );
      savedPost.videoUrl = uploadedVideo.url;
    }

    // Auto-upload any deferred carousel/additional base64 images too
    if (Array.isArray(savedPost.additionalImages) && savedPost.additionalImages.length > 0) {
      const uploadedSlides: string[] = [];
      for (let i = 0; i < savedPost.additionalImages.length; i++) {
        const slideImg = savedPost.additionalImages[i];
        if (slideImg && slideImg.startsWith('data:image/')) {
          const uploadedSlide = await uploadDataUriToCloud(
            slideImg,
            `${savedPost.slug || savedPost.id}-slide-${i + 1}`
          );
          uploadedSlides.push(uploadedSlide.url);
        } else if (slideImg) {
          uploadedSlides.push(slideImg);
        }
      }
      savedPost.additionalImages = uploadedSlides;
    }

    // Strip transient migration metadata fields before persisting PromptPost
    const previousImageUrl = (post as any).previousImageUrl as string | undefined;
    const previousAdditionalImages = Array.isArray((post as any).previousAdditionalImages)
      ? ((post as any).previousAdditionalImages as string[])
      : [];
    delete (savedPost as any).previousImageUrl;
    delete (savedPost as any).previousAdditionalImages;

    // Record automatic SEO redirect mappings whenever an old Cloudinary URL is replaced by a new CDN URL
    const redirectPairs: Array<[string, string]> = [];
    const checkRedirectPair = (oldUrl?: string, newUrl?: string) => {
      if (!oldUrl || !newUrl || oldUrl === newUrl) return;
      if (oldUrl.includes('res.cloudinary.com/') && !newUrl.includes('res.cloudinary.com/')) {
        redirectPairs.push([oldUrl, newUrl]);
        const cleanOld = oldUrl.split('?')[0].trim();
        if (cleanOld) redirectPairs.push([cleanOld, newUrl]);
        const oldAssetPath = extractCloudinaryAssetPath(oldUrl);
        if (oldAssetPath) redirectPairs.push([oldAssetPath, newUrl]);
      }
    };

    checkRedirectPair(existing?.imageUrl, savedPost.imageUrl);
    checkRedirectPair(previousImageUrl, savedPost.imageUrl);

    const oldSlides = existing?.additionalImages || [];
    const newSlides = savedPost.additionalImages || [];
    for (let i = 0; i < newSlides.length; i++) {
      checkRedirectPair(oldSlides[i], newSlides[i]);
      checkRedirectPair(previousAdditionalImages[i], newSlides[i]);
    }

    if (redirectPairs.length > 0) {
      try {
        const currentRedirects = readJsonFile<Record<string, string>>(MEDIA_REDIRECTS_FILE, {});
        for (const [fromKey, toVal] of redirectPairs) {
          currentRedirects[fromKey] = toVal;
        }
        writeJsonFile(MEDIA_REDIRECTS_FILE, currentRedirects);

        if (isFirebaseConfigured()) {
          const mapPatch: Record<string, string> = {};
          for (const [fromKey, toVal] of redirectPairs) {
            mapPatch[fromKey] = toVal;
          }
          await setDoc(
            doc(firestoreDb, 'settings', 'media_redirects'),
            { map: mapPatch, updatedAt: now },
            { merge: true }
          ).catch(() => {});
        }
      } catch (redirErr) {
        console.warn('Media redirect mapping notice:', redirErr);
      }
    }

    // Update in-memory posts without overwriting data/posts.json (posts.json updates ONLY on explicit GitHub push)
    try {
      const idx = posts.findIndex((p) => p.id === savedPost.id);
      const nextPosts = [...posts];
      if (idx !== -1) {
        nextPosts[idx] = savedPost;
      } else {
        nextPosts.unshift(savedPost);
      }
      const cleanedNext = ServerStorage.deduplicatePosts(nextPosts);
      memoryPosts = cleanedNext;
      memoryPostsTimestamp = Date.now();
    } catch (syncLocalErr) {
      console.warn('Memory cache update notice:', syncLocalErr);
    }

    // Persist locally in memory + tmp overlay without overwriting data/posts.json until explicit GitHub push
    unrecordDeletedPostId(savedPost.id);
    await recordRecentPostEditOverlay(savedPost);

    // Auto-create category if needed
    if (savedPost.category && savedPost.category.trim()) {
      try {
        const catName = savedPost.category.trim();
        const existingCats = await ServerStorage.getAllCategories();
        const exists = existingCats.some((c) => c.name.toLowerCase() === catName.toLowerCase());

        if (!exists) {
          const cleanSlug =
            catName
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;

          const newCategory: Category = {
            id: `cat-${Date.now()}`,
            name: catName,
            slug: cleanSlug,
            iconName: 'Sparkles',
            description: `${catName} AI image prompts and inspirations.`,
            imageUrl: savedPost.imageUrl,
            count: 1,
            sortOrder: existingCats.length + 1,
          };
          await ServerStorage.saveCategory(newCategory);
        }
      } catch (e) {
        console.error('Auto create category error:', e);
      }
    }

    return savedPost;
  },

  savePostsBatch: async (postsToUpdate: PromptPost[]): Promise<PromptPost[]> => {
    if (!Array.isArray(postsToUpdate) || postsToUpdate.length === 0) {
      return ServerStorage.getAdminCatalogPosts();
    }
    const existingAll = await ServerStorage.mergePostsWithSources({ forceRemote: false });
    const byId = new Map<string, PromptPost>();
    for (const p of existingAll) {
      if (p?.id) byId.set(p.id, p);
    }

    const diskTemp = readPendingEditsTemp();
    const combinedEdits: Record<string, PromptPost> = { ...diskTemp, ...memoryRecentEdits };

    for (const p of postsToUpdate) {
      if (!p?.id) continue;
      unrecordDeletedPostId(p.id);
      byId.set(p.id, p);
      combinedEdits[p.id] = p;
    }

    const cappedEdits = Object.fromEntries(
      Object.entries(combinedEdits)
        .sort((a, b) => getPostVersionTime(b[1]) - getPostVersionTime(a[1]))
        .slice(0, 80)
    );
    memoryRecentEdits = cappedEdits;
    writePendingEditsTemp(cappedEdits);

    const cleanedAll = ServerStorage.deduplicatePosts(Array.from(byId.values()));
    memoryPosts = cleanedAll;
    memoryPostsTimestamp = Date.now();

    return cleanedAll;
  },

  deletePost: async (id: string, token?: string): Promise<void> => {
    return ServerStorage.deletePosts([id], token);
  },

  deletePosts: async (ids: string[], _token?: string): Promise<void> => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const cleanIds = ids.filter(Boolean);
    if (cleanIds.length === 0) return;
    const idSet = new Set(cleanIds);

    recordDeletedPostIds(cleanIds);

    // Update in-memory cache and pending edits without overwriting data/posts.json until explicit GitHub push
    try {
      const diskTemp = readPendingEditsTemp();
      for (const id of cleanIds) {
        delete memoryRecentEdits[id];
        delete diskTemp[id];
      }
      writePendingEditsTemp(diskTemp);
      const currentPosts = await ServerStorage.mergePostsWithSources({ forceRemote: false });
      const filteredLocal = currentPosts.filter((p) => p && !idSet.has(p.id));
      memoryPosts = filteredLocal;
      memoryPostsTimestamp = Date.now();
    } catch (localDelErr) {
      console.warn('Memory delete sync notice:', localDelErr);
    }
  },

  restorePosts: async (incomingPosts: PromptPost[], mode: 'replace' | 'merge'): Promise<PromptPost[]> => {
    const now = new Date().toISOString();

    // Clean and validate incoming posts
    const cleanIncoming = incomingPosts.map((p, idx) => {
      const id = p.id || `prompt-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`;
      const title = p.title?.trim() || `Prompt #${idx + 1}`;
      const slug =
        p.slug ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '') ||
        `prompt-${Date.now()}-${idx}`;
      return {
        ...p,
        id,
        title,
        slug,
        promptText: p.promptText || title,
        category: p.category || 'General',
        aiTool: p.preferredAi || p.aiTool || 'ChatGPT',
        imageUrl: p.imageUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe',
        tags: cleanTagsArray(p.tags || ['AI Prompt']),
        status:
          p.status === 'trash'
            ? ('trash' as const)
            : p.status === 'draft'
              ? ('draft' as const)
              : ('published' as const),
        viewsCount: Number(p.viewsCount) || 0,
        copiesCount: Number(p.copiesCount) || 0,
        likesCount: Number(p.likesCount) || 0,
        createdAt: p.createdAt || now,
        updatedAt: now,
      };
    });

    let finalList: PromptPost[] = [];

    if (mode === 'replace') {
      finalList = cleanIncoming;
      memoryPosts = cleanIncoming;
    } else {
      // Merge mode: combine existing + incoming by ID
      const existing = hydrateCompactPosts(readJsonFile<unknown[]>(POSTS_FILE, []));
      const map = new Map<string, PromptPost>();
      for (const p of existing) {
        if (p.id) map.set(p.id, p);
      }
      for (const p of cleanIncoming) {
        if (p.id) map.set(p.id, p);
      }
      finalList = Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      memoryPosts = finalList;
    }

    ServerStorage.applyReconciledPosts(finalList, { writeLocalJson: true });
    return finalList;
  },

  incrementViews: async (id: string, token?: string): Promise<void> => {
    // Views tracking removed to eliminate writes and reads
    return;
  },

  incrementCopies: async (id: string, token?: string): Promise<void> => {
    if (memoryPosts) {
      const p = memoryPosts.find((x) => x.id === id);
      if (p) p.copiesCount = (p.copiesCount || 0) + 1;
    }
    // Copies count tracked in-memory/firebase, do not mutate posts.json
  },

  incrementCopyCount: async (id: string, token?: string): Promise<void> => {
    return await ServerStorage.incrementCopies(id, token);
  },

  incrementViewCount: async (id: string, token?: string): Promise<void> => {
    // Views tracking removed to eliminate writes and reads
    return;
  },

  toggleLike: async (id: string, token?: string): Promise<void> => {
    // Likes system removed
    return;
  },

  // Categories
  getAllCategories: async (postsForDerivation?: PromptPost[]): Promise<Category[]> => {
    const baseDefaults =
      INITIAL_FEED_CATEGORIES.length > 0
        ? INITIAL_FEED_CATEGORIES
        : INITIAL_CATEGORIES.map((c, i) => ({ ...c, sortOrder: i }));

    let localCats: Category[] = [];
    try {
      localCats = readJsonFile<Category[]>(CATEGORIES_FILE, baseDefaults);
    } catch {
      localCats = baseDefaults;
    }

    const catMap = new Map<string, Category>();
    const upsertCat = (c: Category) => {
      if (!c?.name) return;
      const key = c.name.toLowerCase().trim();
      if (!key) return;
      if (!catMap.has(key)) {
        catMap.set(key, c);
      }
    };

    if (Array.isArray(memoryCategories)) {
      for (const c of memoryCategories) upsertCat(c);
    }
    for (const c of localCats) upsertCat(c);
    for (const c of baseDefaults) upsertCat(c);
    for (const c of INITIAL_CATEGORIES) upsertCat(c);

    // Ensure every active category referenced in posts.json is always included
    const sourcePosts =
      Array.isArray(postsForDerivation) && postsForDerivation.length > 0
        ? postsForDerivation
        : await ServerStorage.getStaticPosts().catch(() => []);
    for (const p of sourcePosts) {
      if (!p?.category || p.status === 'trash') continue;
      const cleanName = p.category.trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (!catMap.has(key)) {
        const slug =
          cleanName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '') || `cat-${catMap.size + 1}`;
        catMap.set(key, {
          id: `cat-${slug}`,
          name: cleanName,
          slug,
          iconName: 'Sparkles',
          description: `${cleanName} AI image prompts and inspirations.`,
          sortOrder: catMap.size,
        });
      }
    }

    const merged = Array.from(catMap.values()).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    memoryCategories = merged;

    return merged;
  },

  saveCategory: async (category: Category): Promise<Category> => {
    const id = category.id || `cat-${Date.now()}`;
    const cleanSlug =
      category.slug ||
      category.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `cat-${Date.now()}`;

    const savedCat: Category = {
      ...category,
      id,
      slug: cleanSlug,
    };

    // 1. Local file
    const currentCats = await ServerStorage.getAllCategories();
    const index = currentCats.findIndex((c) => c.id === id || c.name.toLowerCase() === savedCat.name.toLowerCase());
    if (index >= 0) {
      currentCats[index] = savedCat;
    } else {
      currentCats.push(savedCat);
    }
    memoryCategories = currentCats;
    writeJsonFile(CATEGORIES_FILE, currentCats);

    // 2. Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'categories', savedCat.id), cleanForFirestore(savedCat));
      } catch (err) {
        console.error('Firestore saveCategory error:', err);
      }
    }

    return savedCat;
  },

  deleteCategory: async (id: string): Promise<boolean> => {
    // 1. Local
    const current = await ServerStorage.getAllCategories();
    const filtered = current.filter(
      (c) => c.id !== id && c.name?.toLowerCase() !== id.toLowerCase() && c.slug !== id
    );
    memoryCategories = filtered;
    writeJsonFile(CATEGORIES_FILE, filtered);

    // 2. Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        await deleteDoc(doc(firestoreDb, 'categories', id));
      } catch (err) {
        console.error('Firestore deleteCategory error:', err);
      }
    }
    return true;
  },

  // Site Settings
  getSettings: async (): Promise<SiteSettings> => {
    if (memorySettings) {
      return memorySettings;
    }
    const local = readJsonFile<SiteSettings>(SETTINGS_FILE, INITIAL_SETTINGS);
    memorySettings = local;
    return local;
  },

  saveSettings: async (settings: Partial<SiteSettings>): Promise<SiteSettings> => {
    const current = await ServerStorage.getSettings();
    const merged: SiteSettings = {
      ...current,
      ...settings,
    };

    // 1. Local file
    memorySettings = merged;
    writeJsonFile(SETTINGS_FILE, merged);

    // 2. Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'site_settings'), cleanForFirestore(merged));
      } catch (err) {
        console.error('Firestore saveSettings error:', err);
      }
    }

    return merged;
  },

  // Tags
  getAllTags: async (): Promise<string[]> => {
    if (memoryTags && memoryTags.length > 0) {
      return memoryTags;
    }
    const local = readJsonFile<string[]>(TAGS_FILE, DEFAULT_TAGS);
    const clean = cleanTagsArray(local);
    memoryTags = clean;
    return clean;
  },

  saveTag: async (tag: string): Promise<string[]> => {
    const current = await ServerStorage.getAllTags();
    const cleanTag = tag.trim();
    if (!cleanTag) return current;

    const exists = current.some((t) => t.toLowerCase() === cleanTag.toLowerCase());
    if (exists) return current;

    const updated = [cleanTag, ...current];
    const cleaned = cleanTagsArray(updated);

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'all_tags'), { tags: cleaned, updatedAt: new Date().toISOString() });
      } catch (err) {
        console.error('Firestore saveTag error:', err);
      }
    }

    memoryTags = cleaned;
    writeJsonFile(TAGS_FILE, cleaned);
    return cleaned;
  },

  deleteTag: async (tag: string): Promise<string[]> => {
    const current = await ServerStorage.getAllTags();
    const targetCanonical = canonicalizeTag(tag);
    const filtered = current.filter(
      (t) => t.toLowerCase() !== tag.toLowerCase() && t.toLowerCase() !== targetCanonical.toLowerCase()
    );

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'all_tags'), { tags: filtered, updatedAt: new Date().toISOString() });
      } catch (err) {
        console.error('Firestore deleteTag error:', err);
      }
    }

    memoryTags = filtered;
    writeJsonFile(TAGS_FILE, filtered);
    return filtered;
  },

  saveAllTags: async (tags: string[]): Promise<string[]> => {
    const cleaned = cleanTagsArray(tags);
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'all_tags'), { tags: cleaned, updatedAt: new Date().toISOString() });
      } catch (err) {
        console.error('Firestore saveAllTags error:', err);
      }
    }
    memoryTags = cleaned;
    writeJsonFile(TAGS_FILE, cleaned);
    return cleaned;
  },

  addTag: async (tag: string): Promise<string[]> => {
    return ServerStorage.saveTag(tag);
  },

  // Search Queries
  getAllSearchQueries: async (limitCount = 50): Promise<SearchQueryItem[]> => {
    return ServerStorage.getSearchQueries(limitCount);
  },

  getTopSearchQueries: async (limitCount = 50): Promise<SearchQueryItem[]> => {
    return ServerStorage.getSearchQueries(limitCount);
  },

  deleteSearchQuery: async (queryText: string): Promise<SearchQueryItem[]> => {
    const current = await ServerStorage.getSearchQueries(100);
    const filtered = current.filter((q) => q.query.toLowerCase() !== queryText.toLowerCase());
    await ServerStorage.restoreSearchQueries(filtered);
    return filtered;
  },
  getSearchQueries: async (limitCount = 50): Promise<SearchQueryItem[]> => {
    if (memorySearchQueries && memorySearchQueries.length > 0) {
      return memorySearchQueries.slice(0, limitCount);
    }
    const local = readJsonFile<SearchQueryItem[]>(SEARCH_QUERIES_FILE, []);
    memorySearchQueries = local;
    return local.slice(0, limitCount);
  },

  recordSearchQuery: async (queryText: string, resultsCount: number, category = 'all'): Promise<void> => {
    const cleanText = (queryText || '').trim();
    if (!cleanText || cleanText.length < 2) return;

    const current = await ServerStorage.getSearchQueries(100);
    const existingIdx = current.findIndex((q) => q.query.toLowerCase() === cleanText.toLowerCase());

    const now = new Date().toISOString();
    let updated: SearchQueryItem[] = [];

    if (existingIdx >= 0) {
      const item = { ...current[existingIdx] };
      item.count = (item.count || 1) + 1;
      item.resultsCount = resultsCount;
      item.createdAt = now;
      item.lastSearched = Date.now();
      updated = [item, ...current.filter((_, i) => i !== existingIdx)];
    } else {
      const newItem: SearchQueryItem = {
        id: `sq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        query: cleanText,
        count: 1,
        resultsCount,
        category,
        createdAt: now,
        lastSearched: Date.now(),
      };
      updated = [newItem, ...current].slice(0, 100);
    }

    memorySearchQueries = updated;
    writeJsonFile(SEARCH_QUERIES_FILE, updated);
  },

  clearAllSearchQueries: async (): Promise<void> => {
    memorySearchQueries = [];
    writeJsonFile(SEARCH_QUERIES_FILE, []);

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'search_queries'), { queries: [], updatedAt: new Date().toISOString() });
      } catch (err) {
        console.error('Firestore clearAllSearchQueries error:', err);
      }
    }
  },

  restoreSearchQueries: async (queries: SearchQueryItem[]): Promise<void> => {
    if (!Array.isArray(queries) || queries.length === 0) return;
    const cleanList = queries
      .filter((q) => q && typeof q.query === 'string' && q.query.trim().length > 0)
      .map((q, idx) => ({
        id: q.id || `sq_${Date.now()}_${idx}`,
        query: q.query.trim(),
        count: Number(q.count) || 1,
        resultsCount: Number(q.resultsCount) || 0,
        category: q.category || 'all',
        createdAt: q.createdAt || new Date().toISOString(),
        lastSearched: Number(q.lastSearched) || Date.now(),
      }));

    memorySearchQueries = cleanList;
    writeJsonFile(SEARCH_QUERIES_FILE, cleanList);

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'search_queries'), { queries: cleanList, updatedAt: new Date().toISOString() });
      } catch (err) {
        console.error('Firestore restoreSearchQueries error:', err);
      }
    }
  },

  // Subscriptions & Memberships
  getUserSubscription: async (email: string): Promise<any | null> => {
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    if (!cleanEmail) return null;
    const cleanKey = cleanEmail.replace(/[^a-z0-9_]/g, '_');

    // 1. Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'subscriptions', cleanKey));
        if (snap.exists()) {
          const sub = snap.data();
          if (sub && sub.planExpiresAt && new Date(sub.planExpiresAt).getTime() < Date.now()) {
            if (sub.queuedPlan) {
              const qp = sub.queuedPlan;
              const qpCfg = PLAN_CONFIGS[qp.planTier as keyof typeof PLAN_CONFIGS] || PLAN_CONFIGS.pro;
              sub.planTier = qp.planTier;
              sub.status = 'active';
              sub.isProUser = true;
              sub.planStartedAt = qp.scheduledStartAt || new Date().toISOString();
              sub.planExpiresAt = qp.scheduledExpiresAt;
              // Accumulate credits: never overwrite or refresh existing balance
              sub.credits = (Number(sub.credits) || 0) + (qp.credits || qpCfg.credits);
              sub.promptRequests = qp.promptRequests || qpCfg.promptRequests;
              sub.aiSearchQuota = qp.aiSearchQuota || qpCfg.aiSearchQuota;
              sub.queuedPlan = null;
              void ServerStorage.saveUserSubscription(sub);
            } else {
              sub.status = 'expired';
            }
          } else if (sub && sub.queuedPlan && new Date(sub.queuedPlan.scheduledStartAt || 0).getTime() <= Date.now()) {
            // Active plan is running and queuedPlan's scheduled start date has already arrived/passed: clear stale queue
            sub.queuedPlan = null;
            void ServerStorage.saveUserSubscription(sub);
          }
          return sub;
        }
      } catch (err) {
        console.warn('Firestore getUserSubscription notice:', err);
      }
    }

    // 2. Local file fallback
    const allSubs = readJsonFile<Record<string, any>>(SUBSCRIPTIONS_FILE, {});
    const localSub = allSubs[cleanEmail] || allSubs[cleanKey] || null;
    if (localSub) {
      if (localSub.planExpiresAt && new Date(localSub.planExpiresAt).getTime() < Date.now()) {
        if (localSub.queuedPlan) {
          const qp = localSub.queuedPlan;
          const qpCfg = PLAN_CONFIGS[qp.planTier as keyof typeof PLAN_CONFIGS] || PLAN_CONFIGS.pro;
          localSub.planTier = qp.planTier;
          localSub.status = 'active';
          localSub.isProUser = true;
          localSub.planStartedAt = qp.scheduledStartAt || new Date().toISOString();
          localSub.planExpiresAt = qp.scheduledExpiresAt;
          // Accumulate credits: never overwrite or refresh existing balance
          localSub.credits = (Number(localSub.credits) || 0) + (qp.credits || qpCfg.credits);
          localSub.promptRequests = qp.promptRequests || qpCfg.promptRequests;
          localSub.aiSearchQuota = qp.aiSearchQuota || qpCfg.aiSearchQuota;
          localSub.queuedPlan = null;
          void ServerStorage.saveUserSubscription(localSub);
        } else {
          localSub.status = 'expired';
        }
      } else if (localSub.queuedPlan && new Date(localSub.queuedPlan.scheduledStartAt || 0).getTime() <= Date.now()) {
        // Active plan is running and queuedPlan's scheduled start date has already arrived/passed: clear stale queue
        localSub.queuedPlan = null;
        void ServerStorage.saveUserSubscription(localSub);
      }
      return localSub;
    }

    return null;
  },

  saveUserSubscription: async (sub: any): Promise<any> => {
    const cleanEmail = sub.email ? sub.email.trim().toLowerCase() : '';
    if (!cleanEmail) return sub;
    const cleanKey = cleanEmail.replace(/[^a-z0-9_]/g, '_');

    const enriched = {
      ...sub,
      email: cleanEmail,
      updatedAt: new Date().toISOString(),
    };

    // 1. Local file
    try {
      const allSubs = readJsonFile<Record<string, any>>(SUBSCRIPTIONS_FILE, {});
      allSubs[cleanEmail] = enriched;
      writeJsonFile(SUBSCRIPTIONS_FILE, allSubs);
    } catch (e) {
      console.error('Error writing subscriptions.json:', e);
    }

    // 2. Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'subscriptions', cleanKey), cleanForFirestore(enriched));
      } catch (err) {
        console.error('Firestore saveUserSubscription error:', err);
      }
    }

    return enriched;
  },

  saveOrder: async (order: any): Promise<void> => {
    if (!order) return;
    const orderId = order.orderId || order.order_id || `order_${Date.now()}`;
    const cleanId = String(orderId).replace(/[^a-z0-9_]/g, '_');

    // 1. Local file
    try {
      const allOrders = readJsonFile<Record<string, any>>(ORDERS_FILE, {});
      allOrders[cleanId] = { ...order, updatedAt: new Date().toISOString() };
      writeJsonFile(ORDERS_FILE, allOrders);
    } catch (e) {
      console.error('Error writing orders.json:', e);
    }

    // 2. Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'orders', cleanId), cleanForFirestore(order));
      } catch (err) {
        console.error('Firestore saveOrder error:', err);
      }
    }
  },

  getUserProfile: async (email: string, userId?: string): Promise<any | null> => {
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    if (!cleanEmail && !userId) return null;
    const cleanKey = cleanEmail ? cleanEmail.replace(/[^a-z0-9_]/g, '_') : '';
    const candidates: any[] = [];

    // 1. Firebase Firestore check
    if (isFirebaseConfigured()) {
      try {
        if (cleanKey) {
          const snap = await getDoc(doc(firestoreDb, 'users', cleanKey));
          if (snap.exists()) candidates.push(snap.data());
        }
        if (userId && userId !== cleanKey) {
          const snap = await getDoc(doc(firestoreDb, 'users', userId));
          if (snap.exists()) candidates.push(snap.data());
        }
      } catch (err) {
        console.warn('Firestore getUserProfile notice:', err);
      }
    }

    // 2. Local file check
    try {
      const allUsers = readJsonFile<Record<string, any>>(USER_PROFILES_FILE, {});
      if (cleanEmail && allUsers[cleanEmail]) {
        candidates.push(allUsers[cleanEmail]);
      }
      if (userId && allUsers[userId]) {
        candidates.push(allUsers[userId]);
      }
    } catch (e) {
      console.error('Error reading users.json:', e);
    }

    // 3. Subscription check
    const sub = await ServerStorage.getUserSubscription(cleanEmail);
    const hasActiveSub = Boolean(
      sub &&
      sub.status === 'active' &&
      (!sub.planExpiresAt || new Date(sub.planExpiresAt).getTime() > Date.now())
    );

    if (candidates.length === 0) {
      if (hasActiveSub) {
        return {
          email: cleanEmail,
          userId,
          planTier: sub.planTier,
          isProUser: true,
          toolCredits: sub.credits,
          aiSearchRemaining: sub.aiSearchQuota,
          promptRequestsRemaining: sub.promptRequests,
          planStartedAt: sub.planStartedAt,
          planExpiresAt: sub.planExpiresAt,
          bookmarkedIds: [],
          likedIds: [],
          unlockedPromptIds: [],
          unlockedPackIds: [],
          aiHistory: [],
          updatedAt: new Date().toISOString(),
        };
      }
      return null;
    }

    candidates.sort((a, b) => {
      const timeA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const timeB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return timeB - timeA;
    });

    const TIER_RANK: Record<string, number> = { free: 0, starter: 1, pro: 2, vip: 3 };

    let highestTier = hasActiveSub ? sub.planTier : 'free';
    let highestStartedAt = hasActiveSub ? sub.planStartedAt : undefined;
    let highestExpiresAt = hasActiveSub ? sub.planExpiresAt : undefined;

    for (const curr of candidates) {
      const hasPaymentProof = Boolean(
        curr.lastPaymentId ||
        curr.paymentId ||
        curr.lastOrderId ||
        curr.source === 'razorpay_verified'
      );
      const hasValidExpiry = Boolean(
        curr.planExpiresAt &&
        !isNaN(new Date(curr.planExpiresAt).getTime()) &&
        new Date(curr.planExpiresAt).getTime() > Date.now()
      );
      const hasPaidTier = Boolean(curr.planTier && curr.planTier !== 'free' && curr.planTier in PLAN_CONFIGS);
      const isPaidCandidate = hasActiveSub || hasPaymentProof || (hasPaidTier && hasValidExpiry) || (hasPaidTier && !curr.planExpiresAt);
      const currTier = isPaidCandidate ? (curr.planTier || (curr.isProUser ? 'starter' : 'free')) : 'free';

      if ((TIER_RANK[currTier] || 0) > (TIER_RANK[highestTier] || 0)) {
        highestTier = currTier;
        highestStartedAt = curr.planStartedAt || highestStartedAt;
        highestExpiresAt = curr.planExpiresAt || highestExpiresAt;
      }
    }

    const matchingCandidate =
      candidates.find((c) => {
        const t = c.planTier || (c.isProUser ? 'pro' : 'free');
        return t === highestTier;
      }) || candidates[0];

    const best = { ...matchingCandidate };

    for (const curr of candidates) {
      best.bookmarkedIds = Array.from(new Set([...(best.bookmarkedIds || []), ...(curr.bookmarkedIds || [])]));
      best.unlockedPromptIds = Array.from(new Set([...(best.unlockedPromptIds || []), ...(curr.unlockedPromptIds || [])]));
      best.unlockedPackIds = Array.from(new Set([...(best.unlockedPackIds || []), ...(curr.unlockedPackIds || [])]));
      best.likedIds = Array.from(new Set([...(best.likedIds || []), ...(curr.likedIds || [])]));
    }

    best.planTier = highestTier;
    best.isProUser = highestTier !== 'free';
    if (highestTier === 'free') {
      best.promptRequestsRemaining = 0;
    }
    best.planStartedAt = highestStartedAt || best.planStartedAt;
    best.planExpiresAt = highestExpiresAt || best.planExpiresAt;
    best.queuedPlan = sub?.queuedPlan || best.queuedPlan || null;

    if (best.planExpiresAt && new Date(best.planExpiresAt).getTime() <= Date.now() && best.queuedPlan) {
      const qp = best.queuedPlan;
      const qpCfg = PLAN_CONFIGS[qp.planTier as keyof typeof PLAN_CONFIGS] || PLAN_CONFIGS.pro;
      best.planTier = qp.planTier;
      best.isProUser = true;
      best.planStartedAt = qp.scheduledStartAt || new Date().toISOString();
      best.planExpiresAt = qp.scheduledExpiresAt;
      // Rule 2: Credits never expire or overwrite; add queued plan credits to existing balance
      best.toolCredits = (Number(best.toolCredits) || 0) + (qp.credits || qpCfg.credits);
      best.promptRequestsRemaining = qp.promptRequests || qpCfg.promptRequests;
      best.aiSearchRemaining = qpCfg.unlimitedSearches ? 999999 : (qp.aiSearchQuota || qpCfg.aiSearchQuota);
      best.queuedPlan = null;
    } else if (best.queuedPlan && new Date(best.queuedPlan.scheduledStartAt || 0).getTime() <= Date.now()) {
      // The scheduled plan has already arrived or plan was already activated; clear stale queue
      best.queuedPlan = null;
    }

    const planCfg = PLAN_CONFIGS[best.planTier as keyof typeof PLAN_CONFIGS] || PLAN_CONFIGS.free;

    if (best.toolCredits === undefined || best.toolCredits === null) {
      best.toolCredits = best.planTier === 'free' ? 5 : planCfg.credits;
    } else {
      best.toolCredits = Number(best.toolCredits);
    }

    if (best.promptRequestsRemaining === undefined || best.promptRequestsRemaining === null) {
      best.promptRequestsRemaining = best.planTier !== 'free' ? planCfg.promptRequests : 0;
    } else {
      best.promptRequestsRemaining = Number(best.promptRequestsRemaining);
    }

    if (planCfg.unlimitedSearches) {
      best.aiSearchRemaining = 999999;
    } else if (best.planTier !== 'free') {
      const currentVal =
        best.aiSearchRemaining !== undefined && best.aiSearchRemaining !== null
          ? Number(best.aiSearchRemaining)
          : undefined;
      if (currentVal === undefined || isNaN(currentVal) || currentVal <= 10) {
        best.aiSearchRemaining = planCfg.aiSearchQuota;
      } else {
        best.aiSearchRemaining = Math.min(currentVal, planCfg.aiSearchQuota);
      }
    } else if (best.aiSearchRemaining === undefined || best.aiSearchRemaining === null) {
      best.aiSearchRemaining = 5;
    } else {
      best.aiSearchRemaining = Math.min(Number(best.aiSearchRemaining), 5);
    }

    return best;
  },

  saveUserProfile: async (email: string, userId: string | undefined, data: any): Promise<any> => {
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    const cleanKey = cleanEmail ? cleanEmail.replace(/[^a-z0-9_]/g, '_') : '';
    const docKey = userId || cleanKey || `u_${Date.now()}`;

    const payload = {
      ...data,
      email: cleanEmail || data.email,
      userId: userId || data.userId || docKey,
      updatedAt: new Date().toISOString(),
    };

    // 1. Local file
    try {
      const allUsers = readJsonFile<Record<string, any>>(USER_PROFILES_FILE, {});
      if (cleanEmail) allUsers[cleanEmail] = payload;
      if (userId) allUsers[userId] = payload;
      writeJsonFile(USER_PROFILES_FILE, allUsers);
    } catch (e) {
      console.error('Error writing users.json:', e);
    }

    // 2. Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        const primaryKey = cleanKey || docKey;
        await setDoc(doc(firestoreDb, 'users', primaryKey), cleanForFirestore(payload));
      } catch (err) {
        console.error('Firestore saveUserProfile error:', err);
      }
    }

    return payload;
  },
};
