import { PromptPost } from '@/types/prompt';

/**
 * Specific @main/ filenames deleted during the GitHub assets migration that return 404 on jsDelivr.
 * If a post is edited/re-uploaded after LEGACY_BROKEN_IMAGE_CUTOFF_ISO, assume it was restored.
 */
const LEGACY_BROKEN_MAIN_FILENAMES = new Set<string>([
  'nw70qqdpkozbh6h2cady.jpg',
  'dreamy-romantic-cinematographic-poster-art.webp',
  'urban-casual-streetwear-portrait-white-suv.webp',
  'nostalgic-memory-wall-portrait.webp',
  'modern-urban-lifestyle-g-wagon-professional-portrait.webp',
]);

const LEGACY_BROKEN_IMAGE_CUTOFF_ISO = '2026-12-01T08:15:00.000Z';

/**
 * Matches the noIndex detection logic used across app/[id]/page.tsx and app/sitemap.ts.
 */
export function isPostNoIndex(post: Partial<PromptPost> | null | undefined): boolean {
  if (!post || typeof post !== 'object') return false;
  const anyPost = post as any;
  return Boolean(
    post.isNoIndex ||
      anyPost.isNoIndex === 'true' ||
      post.parameters?.isNoIndex === true ||
      post.parameters?.isNoIndex === 'true' ||
      anyPost.seo?.noIndex ||
      anyPost.seo?.isNoIndex
  );
}

/**
 * Detects whether a prompt lacks a working display image (empty URL or known-missing @main/ asset URL).
 * As soon as a new image is uploaded or pasted (e.g. commit-pinned @<sha>/prompts/... or any valid URL),
 * this immediately returns false so the prompt unhides automatically.
 */
export function hasKnownMissingImage(post: Partial<PromptPost> | null | undefined): boolean {
  if (!post || typeof post !== 'object') return true;
  const rawUrl = typeof post.imageUrl === 'string' ? post.imageUrl.trim() : '';
  if (!rawUrl) return true;

  // Known broken pattern 1: legacy double /prompts/prompts/ path on @main
  if (/zeena-prompt-assets@main\/(?:.*\/)?prompts\/prompts\//i.test(rawUrl)) {
    return true;
  }

  // Known broken pattern 2: legacy timestamp filenames @main/prompts/prompt-<digits>.<ext>
  if (/zeena-prompt-assets@main\/prompts\/prompt-\d+\./i.test(rawUrl)) {
    return true;
  }

  // Known broken pattern 3: specific deleted @main/ filenames (unless updated after restoration began)
  const mainFileMatch = rawUrl.match(/zeena-prompt-assets@main\/prompts\/([^/?#]+)$/i);
  if (mainFileMatch && LEGACY_BROKEN_MAIN_FILENAMES.has(mainFileMatch[1])) {
    const updatedAt = typeof post.updatedAt === 'string' ? post.updatedAt : '';
    if (!updatedAt || updatedAt <= LEGACY_BROKEN_IMAGE_CUTOFF_ISO) {
      return true;
    }
  }

  return false;
}

/**
 * Public frontend visibility rule:
 * - Must be published
 * - Prompts with indexing ON (!isNoIndex) ALWAYS stay visible so organic users never hit 404s
 * - Prompts with valid/restored images ALWAYS stay visible
 * - Prompts that are both noIndex AND missing their image are temporarily hidden on public frontend
 *   (while staying visible & editable in Admin Panel).
 */
export function isPromptVisibleOnFrontend(post: Partial<PromptPost> | null | undefined): boolean {
  if (!post || post.status !== 'published') return false;
  if (!isPostNoIndex(post)) return true;
  return !hasKnownMissingImage(post);
}
