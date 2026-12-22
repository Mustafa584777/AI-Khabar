import { PushNotificationItem } from '@/types/notification';
import { getOptimizedImageUrl } from '@/lib/utils';

const LEGACY_REMOVED_IMAGE_MAP: Record<string, string> = {
  'prompt-1793970406067.jpg':
    'https://cdn.jsdelivr.net/gh/Mustafa584777/zeena-prompt-assets@03276485ae3fef9701d0ac2591e972e42132a04d/prompts/digital-pop-art-portrait-with-glitch-ui-elements.webp',
  'prompt-1793789117792.jpg':
    'https://cdn.jsdelivr.net/gh/Mustafa584777/zeena-prompt-assets@6e8ab6e6b022e5179173fec50936d65f4b30430c/prompts/ethereal-neon-glitch-portrait.webp',
  'prompt-1793341266899.jpg':
    'https://cdn.jsdelivr.net/gh/Mustafa584777/zeena-prompt-assets@5c795bfce738dae2f7b15ae9258ee4707574fd1c/prompts/digital-glitch-dispersion-portrait.webp',
  'prompt-1793336668786.jpg':
    'https://cdn.jsdelivr.net/gh/Mustafa584777/zeena-prompt-assets@078d0e89b751ae9ab693f07a5901889e26bc8e21/prompts/glitch-motion-portraiture-high-fashion-editorial-photography.webp',
};

const LEGACY_ROUTE_MAP: Record<string, string> = {
  '/glitch-core-archive-portrait-prompt': '/digital-pop-art-portrait-with-glitch-ui-elements',
};

export function sanitizeNotificationImageUrl(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  for (const [legacyFile, liveUrl] of Object.entries(LEGACY_REMOVED_IMAGE_MAP)) {
    if (trimmed.includes(legacyFile)) {
      return liveUrl;
    }
  }

  // Convert any remaining legacy Cloudinary URLs via global media redirects / jsDelivr fallback
  if (trimmed.includes('res.cloudinary.com/')) {
    const mapped = getOptimizedImageUrl(trimmed, 800);
    // If mapping could not replace a deleted Cloudinary URL, drop it so cards never render broken tiles
    if (!mapped || mapped.includes('res.cloudinary.com/idbpgaqz/')) {
      return '';
    }
    return mapped;
  }

  return trimmed;
}

export function sanitizeNotificationUrl(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '/';
  const trimmed = rawUrl.trim();
  return LEGACY_ROUTE_MAP[trimmed] || trimmed;
}

export function sanitizeNotificationItem(item: PushNotificationItem): {
  item: PushNotificationItem;
  changed: boolean;
} {
  let changed = false;

  const nextImageUrl = sanitizeNotificationImageUrl(item.imageUrl);
  if (nextImageUrl !== (item.imageUrl || '')) {
    changed = true;
  }

  const rawCollage = Array.isArray(item.collageImages) ? item.collageImages : [];
  const nextCollage = rawCollage
    .map((u) => sanitizeNotificationImageUrl(u))
    .filter((u): u is string => Boolean(u));
  if (
    nextCollage.length !== rawCollage.length ||
    nextCollage.some((u, idx) => u !== rawCollage[idx])
  ) {
    changed = true;
  }

  const nextUrl = sanitizeNotificationUrl(item.url);
  if (nextUrl !== item.url) {
    changed = true;
  }

  const nextButtons = Array.isArray(item.actionButtons)
    ? item.actionButtons.map((btn) => {
        const mappedUrl = sanitizeNotificationUrl(btn.url);
        if (mappedUrl !== btn.url) changed = true;
        return { ...btn, url: mappedUrl };
      })
    : item.actionButtons;

  let nextTitle = item.title;
  let nextBody = item.body;
  if (
    item.id === 'notif-1794049367750-ottp' &&
    item.title === '🔥 New: Glitch-Core Archive Portrait Prompt'
  ) {
    nextTitle = '🔥 New: Digital Pop Art Glitch Portrait Prompt';
    nextBody =
      'Both for girls and boys — Try in ChatGPT or Gemini. Create an ultra-realistic distressed editorial glitch portrait poster using your uploaded photo.';
    changed = true;
  }

  if (!changed) {
    return { item, changed: false };
  }

  return {
    item: {
      ...item,
      title: nextTitle,
      body: nextBody,
      imageUrl: nextImageUrl || nextCollage[0] || '',
      collageImages: nextCollage,
      url: nextUrl,
      actionButtons: nextButtons,
    },
    changed: true,
  };
}

export function sanitizeNotifications(list: PushNotificationItem[]): {
  items: PushNotificationItem[];
  changed: boolean;
} {
  if (!Array.isArray(list)) return { items: [], changed: false };
  let anyChanged = false;
  const items = list.map((entry) => {
    const res = sanitizeNotificationItem(entry);
    if (res.changed) anyChanged = true;
    return res.item;
  });
  return { items, changed: anyChanged };
}
