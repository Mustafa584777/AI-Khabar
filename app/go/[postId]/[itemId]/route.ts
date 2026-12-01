import { NextRequest, NextResponse } from 'next/server';
import { ServerStorage } from '@/lib/server-storage';
import { getPromptSlug } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CRAWL_HEADERS: Record<string, string> = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  'Referrer-Policy': 'no-referrer',
};

function sanitizeExternalHttpUrl(rawUrl?: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {}
  return null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ postId: string; itemId: string }> }
) {
  const { postId: rawPostId, itemId: rawItemId } = await context.params;
  const postId = decodeURIComponent(rawPostId || '').trim();
  const itemId = decodeURIComponent(rawItemId || '').trim();

  let matchedPost = null;
  try {
    const staticPosts = await ServerStorage.getStaticPosts();
    matchedPost =
      staticPosts.find((p) => p.id === postId || p.slug === postId) || null;

    if (!matchedPost) {
      const freshPosts = await ServerStorage.getAllPosts(true, true);
      matchedPost =
        freshPosts.find((p) => p.id === postId || p.slug === postId) || null;
    }
  } catch {}

  if (matchedPost && Array.isArray(matchedPost.affiliateProducts)) {
    const targetItem = matchedPost.affiliateProducts.find(
      (item) => item && item.id === itemId
    );
    const safeDestination = sanitizeExternalHttpUrl(targetItem?.amazonUrl);
    if (safeDestination) {
      return new NextResponse(null, {
        status: 307,
        headers: {
          Location: safeDestination,
          ...NO_CRAWL_HEADERS,
        },
      });
    }
  }

  const fallbackPath = matchedPost ? `/${getPromptSlug(matchedPost)}` : '/';
  const fallbackUrl = new URL(fallbackPath, req.url);
  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: fallbackUrl.toString(),
      ...NO_CRAWL_HEADERS,
    },
  });
}
