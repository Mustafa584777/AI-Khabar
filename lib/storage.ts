import { Category, PromptPost, SiteSettings, UserAccount, AIHistoryItem, PromptRequestItem } from '@/types/prompt';
import {
  INITIAL_FEED_POSTS,
  INITIAL_FEED_CATEGORIES as INITIAL_CATEGORIES,
  INITIAL_FEED_SETTINGS as INITIAL_SETTINGS,
} from './initial-feed';
import { dedupeAndAssignUniqueSlugs, getPromptSlug } from './utils';

const STORAGE_KEY_BOOKMARKS = 'promptcms_user_bookmarks';
const STORAGE_KEY_LIKES = 'promptcms_user_likes';
const STORAGE_KEY_USER_ACCOUNT = 'promptcms_user_account';
const STORAGE_KEY_AI_HISTORY = 'promptcms_ai_history';
const STORAGE_KEY_CACHED_POSTS = 'promptcms_cached_posts';
const STORAGE_KEY_CACHED_CATEGORIES = 'promptcms_cached_categories';
const STORAGE_KEY_CACHED_TAGS = 'promptcms_cached_tags';
const STORAGE_KEY_CACHED_SETTINGS = 'promptcms_cached_settings';
const STORAGE_KEY_PENDING_POST_EDITS = 'promptcms_pending_post_edits';
const STORAGE_KEY_PENDING_DELETED_IDS = 'promptcms_deleted_ids';
const STORAGE_KEY_PENDING_GITHUB_PUSH = 'promptcms_pending_github_push';

function getPostVersionTime(p?: Partial<PromptPost> | null): number {
  if (!p) return 0;
  const t = new Date(p.updatedAt || p.publishedAt || p.createdAt || 0).getTime();
  return Number.isFinite(t) ? t : 0;
}

export function mergeCategoriesWithDefaults(
  incomingCats: Category[],
  activePosts?: PromptPost[]
): Category[] {
  const map = new Map<string, Category>();
  const addCat = (cat: Category | undefined | null) => {
    if (!cat || !cat.name) return;
    const key = cat.name.toLowerCase().trim();
    if (!key) return;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, cat);
    } else {
      map.set(key, {
        ...existing,
        ...cat,
        description: cat.description || existing.description,
        iconName: cat.iconName || existing.iconName || 'Sparkles',
      });
    }
  };

  for (const c of INITIAL_CATEGORIES) addCat(c);
  if (Array.isArray(incomingCats)) {
    for (const c of incomingCats) addCat(c);
  }

  if (Array.isArray(activePosts)) {
    for (const post of activePosts) {
      if (!post?.category || post.status === 'trash') continue;
      const cleanName = post.category.trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (!map.has(key)) {
        const slug =
          cleanName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '') || `cat-${map.size + 1}`;
        map.set(key, {
          id: `cat-${slug}`,
          name: cleanName,
          slug,
          iconName: 'Sparkles',
          description: `${cleanName} AI image prompts and inspirations.`,
          sortOrder: map.size,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
}

export const StorageService = {
  // Instant Cache for Fast 0ms Page Load
  getCachedPosts: (): PromptPost[] => {
    return INITIAL_FEED_POSTS || [];
  },

  saveCachedPosts: (_posts: PromptPost[]): void => {
    // No-op: base site prompts are driven by posts.json; admin local changes use pending edits cache
  },

  // Admin Browser Cache for Real-Time Local Changes (before GitHub push)
  getPendingPostEdits: (): Record<string, PromptPost> => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PENDING_POST_EDITS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, PromptPost>)
        : {};
    } catch {
      return {};
    }
  },

  getPendingDeletedPostIds: (): string[] => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PENDING_DELETED_IDS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === 'string' && x.length > 0)
        : [];
    } catch {
      return [];
    }
  },

  hasPendingPostChanges: (): boolean => {
    if (typeof window === 'undefined') return false;
    const edits = StorageService.getPendingPostEdits();
    const deleted = StorageService.getPendingDeletedPostIds();
    return Object.keys(edits).length > 0 || deleted.length > 0;
  },

  savePendingPostEdit: (post: PromptPost): void => {
    if (typeof window === 'undefined' || !post?.id) return;
    try {
      const edits = StorageService.getPendingPostEdits();
      const safePost: PromptPost = { ...post };
      // Guard against oversized inline base64 hitting 5MB localStorage quota
      if (safePost.imageUrl && safePost.imageUrl.startsWith('data:') && safePost.imageUrl.length > 200_000) {
        const prevImg = edits[post.id]?.imageUrl;
        if (prevImg && !prevImg.startsWith('data:')) {
          safePost.imageUrl = prevImg;
        }
      }
      edits[post.id] = safePost;
      try {
        localStorage.setItem(STORAGE_KEY_PENDING_POST_EDITS, JSON.stringify(edits));
      } catch {
        // Fallback: keep only most recent 50 edits if localStorage quota is tight
        const trimmed = Object.fromEntries(
          Object.entries(edits)
            .sort((a, b) => getPostVersionTime(b[1]) - getPostVersionTime(a[1]))
            .slice(0, 50)
        );
        localStorage.setItem(STORAGE_KEY_PENDING_POST_EDITS, JSON.stringify(trimmed));
      }

      const deleted = StorageService.getPendingDeletedPostIds().filter((id) => id !== post.id);
      if (deleted.length > 0) {
        localStorage.setItem(STORAGE_KEY_PENDING_DELETED_IDS, JSON.stringify(deleted));
      } else {
        localStorage.removeItem(STORAGE_KEY_PENDING_DELETED_IDS);
      }
    } catch (e) {
      console.warn('Error saving pending post edit to localStorage:', e);
    }
  },

  savePendingPostEditsBatch: (postsToSave: PromptPost[]): void => {
    if (typeof window === 'undefined' || !Array.isArray(postsToSave) || postsToSave.length === 0) return;
    try {
      const edits = StorageService.getPendingPostEdits();
      const restoredIds = new Set<string>();
      for (const p of postsToSave) {
        if (!p?.id) continue;
        edits[p.id] = p;
        restoredIds.add(p.id);
      }
      localStorage.setItem(STORAGE_KEY_PENDING_POST_EDITS, JSON.stringify(edits));
      const deleted = StorageService.getPendingDeletedPostIds().filter((id) => !restoredIds.has(id));
      if (deleted.length > 0) {
        localStorage.setItem(STORAGE_KEY_PENDING_DELETED_IDS, JSON.stringify(deleted));
      } else {
        localStorage.removeItem(STORAGE_KEY_PENDING_DELETED_IDS);
      }
    } catch (e) {
      console.warn('Error saving pending post batch to localStorage:', e);
    }
  },

  addPendingDeletedPostIds: (ids: string[]): void => {
    if (typeof window === 'undefined' || !Array.isArray(ids) || ids.length === 0) return;
    try {
      const currentDeleted = new Set(StorageService.getPendingDeletedPostIds());
      const edits = StorageService.getPendingPostEdits();
      let editsChanged = false;
      for (const id of ids) {
        if (!id) continue;
        currentDeleted.add(id);
        if (edits[id]) {
          delete edits[id];
          editsChanged = true;
        }
      }
      localStorage.setItem(STORAGE_KEY_PENDING_DELETED_IDS, JSON.stringify(Array.from(currentDeleted)));
      if (editsChanged) {
        localStorage.setItem(STORAGE_KEY_PENDING_POST_EDITS, JSON.stringify(edits));
      }
    } catch (e) {
      console.warn('Error saving deleted post IDs to localStorage:', e);
    }
  },

  clearPendingPostChanges: (): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(STORAGE_KEY_PENDING_POST_EDITS);
      localStorage.removeItem(STORAGE_KEY_PENDING_DELETED_IDS);
      localStorage.removeItem(STORAGE_KEY_PENDING_GITHUB_PUSH);
    } catch {}
  },

  applyPendingChangesToPosts: (
    basePosts: PromptPost[],
    includeNonPublished = false
  ): PromptPost[] => {
    const edits = StorageService.getPendingPostEdits();
    const deletedSet = new Set(StorageService.getPendingDeletedPostIds());
    const editEntries = Object.values(edits);

    if (editEntries.length === 0 && deletedSet.size === 0) {
      const normalized = dedupeAndAssignUniqueSlugs(basePosts);
      return includeNonPublished
        ? normalized
        : normalized.filter((p) => p && p.status === 'published');
    }

    const byId = new Map<string, PromptPost>();
    const orderedIds: string[] = [];

    const addOrUpdate = (raw: PromptPost, prependIfNew: boolean) => {
      if (!raw?.id || deletedSet.has(raw.id)) return;
      const slug = getPromptSlug(raw);
      if (!byId.has(raw.id)) {
        byId.set(raw.id, { ...raw, slug });
        if (prependIfNew) orderedIds.unshift(raw.id);
        else orderedIds.push(raw.id);
        return;
      }
      const existing = byId.get(raw.id)!;
      byId.set(raw.id, { ...existing, ...raw, id: raw.id, slug });
    };

    for (const p of basePosts) {
      addOrUpdate(p, false);
    }
    for (const edited of editEntries) {
      const existing = byId.get(edited.id);
      if (!existing || getPostVersionTime(edited) >= getPostVersionTime(existing)) {
        addOrUpdate(edited, true);
      }
    }

    const rawResult = orderedIds
      .map((id) => byId.get(id)!)
      .filter((p) => Boolean(p) && !deletedSet.has(p.id));
    const result = dedupeAndAssignUniqueSlugs(rawResult);

    return includeNonPublished
      ? result
      : result.filter((p) => p.status === 'published');
  },

  getCachedCategories: (): Category[] => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_CACHED_CATEGORIES);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return mergeCategoriesWithDefaults(parsed);
          }
        }
      } catch (e) {
        console.error('Error reading cached categories:', e);
      }
    }
    return INITIAL_CATEGORIES;
  },

  saveCachedCategories: (categories: Category[]): void => {
    if (typeof window !== 'undefined' && Array.isArray(categories)) {
      try {
        localStorage.setItem(STORAGE_KEY_CACHED_CATEGORIES, JSON.stringify(categories));
      } catch (e) {
        console.error('Error saving cached categories:', e);
      }
    }
  },

  getCachedTags: (): string[] => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_CACHED_TAGS);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  },

  saveCachedTags: (tags: string[]): void => {
    if (typeof window !== 'undefined' && Array.isArray(tags)) {
      try {
        localStorage.setItem(STORAGE_KEY_CACHED_TAGS, JSON.stringify(tags));
      } catch (e) {
        console.error('Error saving cached tags:', e);
      }
    }
  },

  getCachedSettings: (): SiteSettings => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_CACHED_SETTINGS);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') return { ...INITIAL_SETTINGS, ...parsed };
        }
      } catch (e) {
        console.error('Error reading cached settings:', e);
      }
    }
    return INITIAL_SETTINGS;
  },

  saveCachedSettings: (settings: SiteSettings): void => {
    if (typeof window !== 'undefined' && settings) {
      try {
        localStorage.setItem(STORAGE_KEY_CACHED_SETTINGS, JSON.stringify(settings));
      } catch (e) {
        console.error('Error saving cached settings:', e);
      }
    }
  },

  clearContentCache: (): void => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(STORAGE_KEY_CACHED_POSTS);
        localStorage.removeItem(STORAGE_KEY_CACHED_CATEGORIES);
        localStorage.removeItem(STORAGE_KEY_CACHED_TAGS);
        localStorage.removeItem(STORAGE_KEY_CACHED_SETTINGS);
      } catch (e) {
        console.warn('Error clearing content localStorage cache:', e);
      }
    }
  },
  // Bookmarks (Client local user preference)
  getBookmarkedIds: (): string[] => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_BOOKMARKS);
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  },

  setBookmarkedIds: (ids: string[]): void => {
    if (typeof window !== 'undefined' && Array.isArray(ids)) {
      try {
        localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(ids));
      } catch (e) {
        console.error(e);
      }
    }
  },

  toggleBookmark: (id: string): boolean => {
    const current = StorageService.getBookmarkedIds();
    let updated: string[];
    let isBookmarked: boolean;

    if (current.includes(id)) {
      updated = current.filter((item) => item !== id);
      isBookmarked = false;
    } else {
      updated = [...current, id];
      isBookmarked = true;
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(updated));
    }
    return isBookmarked;
  },

  // Likes (Client local user preference)
  getLikedIds: (): string[] => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_LIKES);
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  },

  setLikedIds: (ids: string[]): void => {
    if (typeof window !== 'undefined' && Array.isArray(ids)) {
      try {
        localStorage.setItem(STORAGE_KEY_LIKES, JSON.stringify(ids));
      } catch (e) {
        console.error(e);
      }
    }
  },

  toggleLikeLocal: (id: string): boolean => {
    const current = StorageService.getLikedIds();
    let updated: string[];
    let isLiked: boolean;

    if (current.includes(id)) {
      updated = current.filter((item) => item !== id);
      isLiked = false;
    } else {
      updated = [...current, id];
      isLiked = true;
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_LIKES, JSON.stringify(updated));
    }
    return isLiked;
  },

  // Unlocked Premium Prompts
  getUnlockedPromptIds: (): string[] => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('auraprompt_unlocked_prompts');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  },

  setUnlockedPromptIds: (ids: string[]): void => {
    if (typeof window !== 'undefined' && Array.isArray(ids)) {
      try {
        localStorage.setItem('auraprompt_unlocked_prompts', JSON.stringify(ids));
      } catch (e) {
        console.error(e);
      }
    }
  },

  // Admin Auth Helpers
  authenticateAdmin: (email: string, pass: string): boolean => {
    const validEmail = 'admin@trendinggeminiprompts.com';
    const validPass = 'admin123';

    if (
      (email.toLowerCase() === validEmail.toLowerCase() || email.toLowerCase() === 'admin') &&
      pass === validPass
    ) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('promptcms_auth', 'true');
        localStorage.setItem('promptcms_auth_time', String(Date.now()));
        localStorage.setItem(
          'promptcms_user',
          JSON.stringify({
            id: 'admin-1',
            name: 'Administrator',
            email: validEmail,
            role: 'Administrator',
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(validEmail.split('@')[0])}&background=0284c7&color=ffffff&size=128&bold=true`,
          })
        );
      }
      return true;
    }
    return false;
  },

  getCurrentUser: () => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('promptcms_user');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return null;
  },

  logoutAdmin: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('promptcms_auth');
      localStorage.removeItem('promptcms_auth_time');
      localStorage.removeItem('promptcms_user');
    }
  },

  // Regular End-User Account (for saving History, Syncing Pins & Taste)
  getUserAccount: (): UserAccount | null => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_USER_ACCOUNT);
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error reading user account:', e);
      }
    }
    return null;
  },

  saveUserAccount: (account: UserAccount): void => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_USER_ACCOUNT, JSON.stringify(account));
    }
  },

  clearAllUserData: (): void => {
    if (typeof window !== 'undefined') {
      const userKeys = [
        STORAGE_KEY_USER_ACCOUNT,
        STORAGE_KEY_BOOKMARKS,
        STORAGE_KEY_LIKES,
        STORAGE_KEY_AI_HISTORY,
        'auraprompt_pro_member',
        'auraprompt_plan_tier',
        'auraprompt_tool_credits',
        'auraprompt_last_credit_date',
        'auraprompt_unlocked_prompts',
        'auraprompt_unlocked_packs',
        'auraprompt_prompt_requests',
        'promptcms_user_taste',
        'auraprompt_user_taste',
        'auraprompt_studio_preload',
        'promptcms_studio_preload',
        'promptcms_studio_image_preload',
        'auraprompt_plan_started_at',
        'auraprompt_plan_expires_at',
        'auraprompt_queued_plan',
        'auraprompt_billing_cycle',
        'auraprompt_saves_limit',
        'auraprompt_ai_search_remaining',
        'auraprompt_ai_search_enabled',
      ];
      userKeys.forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch {}
      });

      // Explicitly reset critical security keys to locked/free guest defaults
      try {
        localStorage.setItem('auraprompt_pro_member', 'false');
        localStorage.setItem('auraprompt_plan_tier', 'free');
        localStorage.setItem('auraprompt_unlocked_prompts', '[]');
        localStorage.setItem('auraprompt_unlocked_packs', '[]');
        localStorage.setItem('auraprompt_tool_credits', '0');
      } catch {}

      // Clear dynamic user-scoped keys from localStorage
      try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (
            key &&
            (key.startsWith('auraprompt_last_credit_date_') ||
              key.startsWith('auraprompt_user_') ||
              key.startsWith('user_sync_') ||
              key.startsWith('auraprompt_signup_modal_') ||
              key.startsWith('auraprompt_signup_bonus_'))
          ) {
            localStorage.removeItem(key);
          }
        }
      } catch {}

      // Clear session storage as well
      try {
        sessionStorage.clear();
      } catch {}
    }
  },

  logoutUserAccount: (): void => {
    StorageService.clearAllUserData();
  },

  // AI Generation & Extraction History
  getAiHistory: (userId?: string): AIHistoryItem[] => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_AI_HISTORY);
        if (saved) {
          const items: AIHistoryItem[] = JSON.parse(saved);
          if (userId) {
            return items.filter((it) => !it.userId || it.userId === userId);
          }
          return items;
        }
      } catch (e) {
        console.error('Error reading AI history:', e);
      }
    }
    return [];
  },

  setAiHistory: (items: AIHistoryItem[]): void => {
    if (typeof window !== 'undefined' && Array.isArray(items)) {
      try {
        localStorage.setItem(STORAGE_KEY_AI_HISTORY, JSON.stringify(items));
      } catch (e) {
        console.error('Error saving AI history:', e);
      }
    }
  },

  saveAiHistoryItem: (item: AIHistoryItem): AIHistoryItem[] => {
    const current = StorageService.getAiHistory();
    // Prepend new item and keep up to 100 entries
    const updated = [item, ...current.filter((it) => it.id !== item.id)].slice(0, 100);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_AI_HISTORY, JSON.stringify(updated));
    }
    return updated;
  },

  deleteAiHistoryItem: (id: string): AIHistoryItem[] => {
    const current = StorageService.getAiHistory();
    const updated = current.filter((it) => it.id !== id);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_AI_HISTORY, JSON.stringify(updated));
    }
    return updated;
  },

  clearAiHistory: (): void => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY_AI_HISTORY);
    }
  },

  // Persistent Reference Photo
  getPersistentRefImage: (): string | null => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('promptcms_persistent_ref_image');
    }
    return null;
  },

  savePersistentRefImage: (url: string | null): void => {
    if (typeof window !== 'undefined') {
      if (url) {
        localStorage.setItem('promptcms_persistent_ref_image', url);
      } else {
        localStorage.removeItem('promptcms_persistent_ref_image');
      }
    }
  },

  // Prompt Requests
  getPromptRequests: (): PromptRequestItem[] => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('promptcms_prompt_requests');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  },

  savePromptRequest: (request: PromptRequestItem): PromptRequestItem[] => {
    const current = StorageService.getPromptRequests();
    const updated = [request, ...current.filter((r) => r.id !== request.id)];
    if (typeof window !== 'undefined') {
      localStorage.setItem('promptcms_prompt_requests', JSON.stringify(updated));
    }
    return updated;
  },

  updatePromptRequest: (updatedReq: PromptRequestItem): PromptRequestItem[] => {
    const current = StorageService.getPromptRequests();
    const updated = current.map((r) => (r.id === updatedReq.id ? updatedReq : r));
    if (typeof window !== 'undefined') {
      localStorage.setItem('promptcms_prompt_requests', JSON.stringify(updated));
    }
    return updated;
  },

  deletePromptRequest: (requestId: string): PromptRequestItem[] => {
    const current = StorageService.getPromptRequests();
    const updated = current.filter((r) => r.id !== requestId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('promptcms_prompt_requests', JSON.stringify(updated));
    }
    return updated;
  },

  setPromptRequests: (reqs: PromptRequestItem[]): void => {
    if (typeof window !== 'undefined' && Array.isArray(reqs)) {
      try {
        localStorage.setItem('promptcms_prompt_requests', JSON.stringify(reqs));
      } catch (e) {
        console.error('Error saving prompt requests:', e);
      }
    }
  },

  getLeaderboardUsers: (): any[] => {
    return [
      { id: 'lb_1', name: 'Sophia Vision', username: '@sophia_ai', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80', points: 42, requestsMade: 4 },
      { id: 'lb_2', name: 'Alex Prompt', username: '@alex_prompt', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80', points: 35, requestsMade: 3 },
      { id: 'lb_3', name: 'Maya Creator', username: '@maya_art', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80', points: 28, requestsMade: 2 },
      { id: 'lb_4', name: 'Liam Render', username: '@liam_3d', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80', points: 19, requestsMade: 1 },
    ];
  },
};
