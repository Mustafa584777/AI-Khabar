import { AITool, PromptPost } from '@/types/prompt';
import { inferPreferredGenders, normalizePreferredGenders } from './gender-utils';
import { isVideoPrompt } from './post-visibility';

const FALLBACK_ISO = '2026-01-01T00:00:00.000Z';

export function deriveIsoTimestampFromPost(raw: Partial<PromptPost> | null | undefined): string {
  if (!raw || typeof raw !== 'object') return FALLBACK_ISO;

  if (typeof raw.createdAt === 'string' && raw.createdAt.trim()) {
    return raw.createdAt;
  }
  if (typeof raw.publishedAt === 'string' && raw.publishedAt.trim()) {
    return raw.publishedAt;
  }

  if (typeof raw.id === 'string') {
    const match = raw.id.match(/^prompt-(\d{12,15})(?:-|$)/);
    if (match) {
      const ms = Number(match[1]);
      if (Number.isFinite(ms) && ms > 1577836800000 && ms < 4102444800000) {
        try {
          return new Date(ms).toISOString();
        } catch {}
      }
    }
  }

  if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim()) {
    return raw.updatedAt;
  }

  return FALLBACK_ISO;
}

export function deriveDeterministicEngagement(id: string, seedHint?: string) {
  let h = 0x811c9dc5;
  const str = id || seedHint || 'prompt-default';
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const pos = Math.abs(h);

  // Deterministic copies between 140 and 4,800
  const baseCopies = (pos % 4660) + 140;
  // Views between 3x and 6x copies + variance
  const baseViews = baseCopies * ((pos % 4) + 3) + (pos % 400);
  // Likes between 35% and 65% of copies
  const baseLikes = Math.floor(baseCopies * 0.5) + (pos % 120);
  // Bookmarks around 30% of copies
  const baseBookmarks = Math.floor(baseCopies * 0.3) + (pos % 60);

  return {
    copiesCount: baseCopies,
    viewsCount: baseViews,
    likesCount: baseLikes,
    bookmarksCount: baseBookmarks,
  };
}

export function normalizePromptVariations(rawList: unknown) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const label =
        typeof obj.label === 'string' && obj.label.trim()
          ? obj.label.trim()
          : typeof obj.title === 'string' && obj.title.trim()
            ? obj.title.trim()
            : 'Prompt Variation';
      const prompt =
        typeof obj.prompt === 'string' && obj.prompt.trim()
          ? obj.prompt.trim()
          : typeof obj.promptText === 'string' && obj.promptText.trim()
            ? obj.promptText.trim()
            : '';
      if (!prompt) return null;
      const useCase =
        typeof obj.useCase === 'string' && obj.useCase.trim()
          ? obj.useCase.trim()
          : typeof obj.tool === 'string' && obj.tool.trim()
            ? `Best for ${obj.tool.trim()}`
            : '';
      const aspectRatio =
        typeof obj.aspectRatio === 'string' && obj.aspectRatio.trim()
          ? obj.aspectRatio.trim()
          : '';
      return {
        label,
        ...(useCase ? { useCase } : {}),
        ...(aspectRatio ? { aspectRatio } : {}),
        prompt,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
}

export function hydrateCompactPost(raw: any): PromptPost {
  const source = raw && typeof raw === 'object' ? raw : {};
  const derivedIso = deriveIsoTimestampFromPost(source);

  const status: PromptPost['status'] =
    source.status === 'trash' ||
    source.status === 'draft' ||
    source.status === 'scheduled' ||
    source.status === 'published'
      ? source.status
      : 'published';

  const aiTool: AITool = (source.preferredAi || source.aiTool || 'ChatGPT') as AITool;
  const createdAt =
    typeof source.createdAt === 'string' && source.createdAt.trim()
      ? source.createdAt
      : derivedIso;
  const updatedAt =
    typeof source.updatedAt === 'string' && source.updatedAt.trim()
      ? source.updatedAt
      : typeof source.publishedAt === 'string' && source.publishedAt.trim()
        ? source.publishedAt
        : derivedIso;
  const publishedAt =
    status === 'published'
      ? typeof source.publishedAt === 'string' && source.publishedAt.trim()
        ? source.publishedAt
        : createdAt
      : source.publishedAt;

  const preferredGender = Array.isArray(source.preferredGender)
    ? normalizePreferredGenders(source.preferredGender)
    : inferPreferredGenders(source.promptText, source.title);

  const isVideo = isVideoPrompt(source);
  const videoUrl = typeof source.videoUrl === 'string' && source.videoUrl.trim() ? source.videoUrl.trim() : undefined;
  const videoFileName =
    typeof source.videoFileName === 'string' && source.videoFileName.trim()
      ? source.videoFileName.trim()
      : undefined;

  const rawViews = Number(source.viewsCount);
  const rawCopies = Number(source.copiesCount);
  const rawLikes = Number(source.likesCount);
  const rawBookmarks = Number(source.bookmarksCount);

  const hasExplicitMetrics =
    (Number.isFinite(rawCopies) && rawCopies > 0) ||
    (Number.isFinite(rawViews) && rawViews > 0) ||
    (Number.isFinite(rawLikes) && rawLikes > 0);

  const engagement = hasExplicitMetrics
    ? {
        copiesCount: Number.isFinite(rawCopies) ? Math.max(0, rawCopies) : 0,
        viewsCount: Number.isFinite(rawViews) ? Math.max(0, rawViews) : 0,
        likesCount: Number.isFinite(rawLikes) ? Math.max(0, rawLikes) : 0,
        bookmarksCount: Number.isFinite(rawBookmarks) ? Math.max(0, rawBookmarks) : 0,
      }
    : deriveDeterministicEngagement(source.id || source.slug || source.title || '', createdAt);

  const isPack = source.postType === 'pack' && Array.isArray(source.packItems);
  const normalizedPackItems = isPack
    ? source.packItems
        .map((item: any, idx: number) => {
          if (!item || typeof item !== 'object') return null;
          const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `item-${idx + 1}`;
          const title = typeof item.title === 'string' && item.title.trim() ? item.title.trim() : `Prompt ${idx + 1}`;
          const imageUrl = typeof item.imageUrl === 'string' ? item.imageUrl.trim() : '';
          const imageAlt = typeof item.imageAlt === 'string' && item.imageAlt.trim() ? item.imageAlt.trim() : title;
          const promptText = typeof item.promptText === 'string' ? item.promptText : '';
          return {
            id,
            title,
            imageUrl,
            imageAlt,
            ...(typeof item.caption === 'string' && item.caption.trim() ? { caption: item.caption.trim() } : {}),
            ...(typeof item.tool === 'string' && item.tool.trim() ? { tool: item.tool.trim() } : {}),
            ...(typeof item.group === 'string' && ['boys', 'girls', 'couple', 'all', 'general'].includes(item.group)
              ? { group: item.group }
              : {}),
            ...(typeof item.aspectRatio === 'string' && item.aspectRatio.trim() ? { aspectRatio: item.aspectRatio.trim() } : {}),
            promptText,
            isFreePreview: Boolean(item.isFreePreview),
            ...(item.isPremium === true ? { isPremium: true } : {}),
            isLocked: Boolean(item.isLocked),
            order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : idx,
          };
        })
        .filter((x: unknown): x is NonNullable<typeof x> => x !== null)
    : undefined;

  const normalizedPackPricing = isPack
    ? {
        accessType: source.packPricing?.accessType === 'paid' ? ('paid' as const) : ('free' as const),
        ...(typeof source.packPricing?.priceInr === 'number' && Number.isFinite(source.packPricing.priceInr)
          ? { priceInr: Math.max(0, Math.round(source.packPricing.priceInr)) }
          : {}),
        ...(typeof source.packPricing?.originalPriceInr === 'number' && Number.isFinite(source.packPricing.originalPriceInr)
          ? { originalPriceInr: Math.max(0, Math.round(source.packPricing.originalPriceInr)) }
          : {}),
        includedInPro: source.packPricing?.includedInPro !== false,
        allowPdfPrint: source.packPricing?.allowPdfPrint !== false,
      }
    : undefined;

  return {
    ...source,
    status,
    aiTool,
    mediaType: isVideo ? 'video' : 'image',
    ...(isPack
      ? {
          postType: 'pack' as const,
          packItems: normalizedPackItems,
          packPricing: normalizedPackPricing,
        }
      : {}),
    ...(videoUrl ? { videoUrl } : {}),
    ...(videoFileName ? { videoFileName } : {}),
    preferredGender,
    tags: Array.isArray(source.tags) ? source.tags : [],
    articleContent: typeof source.articleContent === 'string' ? source.articleContent : '',
    ...(Array.isArray(source.howToSteps) && source.howToSteps.length > 0
      ? {
          howToSteps: source.howToSteps.filter(
            (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0
          ),
        }
      : {}),
    ...(() => {
      const normalizedVariations = normalizePromptVariations(source.promptVariations);
      return normalizedVariations.length > 0 ? { promptVariations: normalizedVariations } : {};
    })(),
    ...(Array.isArray(source.expertTips) && source.expertTips.length > 0
      ? { expertTips: source.expertTips }
      : {}),
    ...(Array.isArray(source.faqs) && source.faqs.length > 0
      ? { faqs: source.faqs }
      : {}),
    ...(Array.isArray(source.relatedLinks) && source.relatedLinks.length > 0
      ? { relatedLinks: source.relatedLinks }
      : {}),
    viewsCount: engagement.viewsCount,
    copiesCount: engagement.copiesCount,
    likesCount: engagement.likesCount,
    bookmarksCount: engagement.bookmarksCount,
    author:
      source.author && typeof source.author === 'object'
        ? source.author
        : {
            name: 'zeenaprompt.com',
            avatar: '/logo.png',
            role: 'Author',
          },
    seo:
      source.seo && typeof source.seo === 'object'
        ? source.seo
        : {
            metaTitle: typeof source.seoTitle === 'string' ? source.seoTitle : '',
            metaDescription: typeof source.seoDescription === 'string' ? source.seoDescription : '',
          },
    createdAt,
    updatedAt,
    publishedAt,
  } as PromptPost;
}

export function hydrateCompactPosts(rawList: unknown): PromptPost[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item) => hydrateCompactPost(item));
}

export function compactPostForJson(
  post: PromptPost,
  options?: { omitPublishedStatus?: boolean }
): Record<string, any> {
  const out: Record<string, any> = { ...post };

  delete out.copiesCount;
  delete out.author;
  delete out.aiTool;
  delete out.createdAt;
  delete out.articleContent;
  delete out.seo;
  delete out.viewsCount;
  delete out.likesCount;
  delete out.publishedAt;
  delete out.bookmarksCount;

  if (!isVideoPrompt(post)) {
    delete out.mediaType;
    delete out.videoUrl;
    delete out.videoFileName;
  } else {
    out.mediaType = 'video';
    if (!post.videoUrl) delete out.videoUrl;
    if (!post.videoFileName) delete out.videoFileName;
  }

  if (options?.omitPublishedStatus || !post.status || post.status === 'published') {
    delete out.status;
  }

  return out;
}

export function compactPostsForJson(
  posts: PromptPost[],
  options?: { omitPublishedStatus?: boolean }
): Array<Record<string, any>> {
  if (!Array.isArray(posts)) return [];
  return posts.map((post) => compactPostForJson(post, options));
}
