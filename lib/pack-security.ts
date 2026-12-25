import { PromptPackItem, PromptPost } from '@/types/prompt';

export function isPackPost(post?: Partial<PromptPost> | null): boolean {
  if (!post) return false;
  return post.postType === 'pack' && Array.isArray(post.packItems) && post.packItems.length > 0;
}

export function isPaidPack(post?: Partial<PromptPost> | null): boolean {
  if (!isPackPost(post)) return false;
  return post?.packPricing?.accessType === 'paid';
}

/**
 * Strips promptText from locked paid pack items so unauthenticated SSR HTML
 * and public catalog API payloads never expose paid prompt copy.
 */
export function sanitizePackForPublic(post: PromptPost): PromptPost {
  if (!isPaidPack(post) || !Array.isArray(post.packItems)) {
    return post;
  }

  const sanitizedItems: PromptPackItem[] = post.packItems.map((item) => {
    const isFree = Boolean(item.isFreePreview);
    if (isFree) {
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
  return posts.map((post) => (isPaidPack(post) ? sanitizePackForPublic(post) : post));
}

export interface ServerUserEntitlementInput {
  profile?: Record<string, any> | null;
  subscription?: Record<string, any> | null;
}

/**
 * Authoritative server-side entitlement check for unlocking a Prompt Pack.
 * Grants access if:
 *  - pack is free (`accessType !== 'paid'`), OR
 *  - pack id or slug is recorded in the server profile's `unlockedPackIds`, OR
 *  - user holds an active unexpired paid subscription AND `includedInPro !== false`.
 */
export function isUserEntitledToPack(
  post: PromptPost,
  { profile, subscription }: ServerUserEntitlementInput
): boolean {
  if (!isPackPost(post)) return false;
  if (!isPaidPack(post)) return true;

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
