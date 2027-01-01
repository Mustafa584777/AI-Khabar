import { PromptPackItem, PromptPost } from '@/types/prompt';

export function isPackPost(post?: Partial<PromptPost> | null): boolean {
  if (!post) return false;
  return post.postType === 'pack' && Array.isArray(post.packItems) && post.packItems.length > 0;
}

export function isPaidPack(post?: Partial<PromptPost> | null): boolean {
  if (!isPackPost(post)) return false;
  return post?.packPricing?.accessType === 'paid';
}

export function isPackItemPremium(item: Partial<PromptPackItem>, post?: Partial<PromptPost> | null): boolean {
  if (item?.isPremium === true) return true;
  if (isPaidPack(post) && !item?.isFreePreview) return true;
  return false;
}

export function hasLockedPackItems(post?: Partial<PromptPost> | null): boolean {
  if (!isPackPost(post)) return false;
  if (isPaidPack(post)) return true;
  return Array.isArray(post?.packItems) && post.packItems.some((item) => Boolean(item?.isPremium));
}

/**
 * Strips promptText from locked paid or per-item Premium pack items so unauthenticated
 * SSR HTML and public catalog API payloads never expose gated prompt copy.
 */
export function sanitizePackForPublic(post: PromptPost): PromptPost {
  if (!hasLockedPackItems(post) || !Array.isArray(post.packItems)) {
    return post;
  }

  const sanitizedItems: PromptPackItem[] = post.packItems.map((item) => {
    const locked = isPackItemPremium(item, post);
    if (!locked) {
      return {
        ...item,
        isLocked: false,
      };
    }
    return {
      ...item,
      promptText: '',
      isLocked: true,
    };
  });

  return {
    ...post,
    packItems: sanitizedItems,
  };
}

export function sanitizePostsForPublic(posts: PromptPost[]): PromptPost[] {
  if (!Array.isArray(posts)) return [];
  return posts.map((post) => (hasLockedPackItems(post) ? sanitizePackForPublic(post) : post));
}

export interface ServerUserEntitlementInput {
  profile?: Record<string, any> | null;
  subscription?: Record<string, any> | null;
}

/**
 * Authoritative server-side entitlement check for unlocking a Prompt Pack or its Premium items.
 * Grants access if:
 *  - pack has no paid pricing and no per-item Premium flags, OR
 *  - pack id or slug is recorded in the server profile's `unlockedPackIds`, OR
 *  - user holds an active unexpired paid subscription AND `includedInPro !== false`.
 */
export function isUserEntitledToPack(
  post: PromptPost,
  { profile, subscription }: ServerUserEntitlementInput
): boolean {
  if (!isPackPost(post)) return false;
  if (!hasLockedPackItems(post)) return true;

  const unlockedPacks: string[] = Array.isArray(profile?.unlockedPackIds)
    ? profile.unlockedPackIds.filter((x: unknown): x is string => typeof x === 'string')
    : [];

  if (unlockedPacks.includes(post.id) || (post.slug && unlockedPacks.includes(post.slug))) {
    return true;
  }

  const includedInPro = post.packPricing?.includedInPro !== false;
  if (!includedInPro) {
    return false;
  }

  const subTier = subscription?.planTier || profile?.planTier;
  const isPaidTier = Boolean(subTier && ['starter', 'pro', 'vip'].includes(subTier));
  const subStatus = subscription?.status;
  const expiresAt = subscription?.planExpiresAt || profile?.planExpiresAt;
  const isUnexpired = !expiresAt || (
    !isNaN(new Date(expiresAt).getTime()) && new Date(expiresAt).getTime() > Date.now()
  );

  if (subscription && subStatus === 'active' && isPaidTier && isUnexpired) {
    return true;
  }

  if ((profile?.isProUser || isPaidTier) && isUnexpired && (profile?.lastPaymentId || subscription?.paymentId)) {
    return true;
  }

  return false;
}
