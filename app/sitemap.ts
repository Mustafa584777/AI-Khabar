import { MetadataRoute } from 'next';
import { ServerStorage } from '@/lib/server-storage';
import { getPromptSlug, getOptimizedImageUrl, getOptimizedVideoUrl, getPromptMetaDescription } from '@/lib/utils';
import { isVideoPrompt } from '@/lib/post-visibility';

export const revalidate = 3600;

function sanitizeSitemapXmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, 'and')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://zeenaprompt.com';

  let posts: any[] = [];
  try {
    // Load published posts directly from local posts.json (zero Firestore reads)
    posts = await ServerStorage.getAllPosts(false, false);
  } catch (err) {
    console.error('Error loading posts for sitemap:', err);
  }

  // 1. Homepage & Essential Pages (Create, About, Contact, Privacy Policy, Disclaimer, Terms)
  const corePages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/create`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/prompt-editor`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/free-gemini-watermark-remover-online`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: {
        languages: {
          en: `${baseUrl}/free-gemini-watermark-remover-online`,
          'pt-BR': `${baseUrl}/removedor-de-marca-dagua-gemini-online`,
        },
      },
    },
    {
      url: `${baseUrl}/removedor-de-marca-dagua-gemini-online`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: {
        languages: {
          en: `${baseUrl}/free-gemini-watermark-remover-online`,
          'pt-BR': `${baseUrl}/removedor-de-marca-dagua-gemini-online`,
        },
      },
    },
    {
      url: `${baseUrl}/ai-face-consistency-guide`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/gemini-vs-chatgpt-photo-prompts`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/indian-couple-ai-photo-prompts`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ai-product-photography-prompts`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/aesthetic-exam-motivation-poster-prompts`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/disclaimer`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];

  // 2. Dynamic Prompts (Strictly https://zeenaprompt.com/[slug] - NO 'prompt' word, NO images)
  // Ensure that any prompt/article marked as noIndex in admin panel is automatically excluded from sitemap.xml
  const promptUrls: MetadataRoute.Sitemap = posts
    .filter((post) => {
      if (!post || !post.title) return false;
      if (post.status !== 'published') return false;
      const isNoIndex = Boolean(
        post.isNoIndex ||
        (post as any).isNoIndex === 'true' ||
        post.parameters?.isNoIndex === true ||
        post.parameters?.isNoIndex === 'true' ||
        (post as any).seo?.noIndex ||
        (post as any).seo?.isNoIndex
      );
      return !isNoIndex;
    })
    .map((post) => {
      const slug = getPromptSlug(post);
      const isVideo = isVideoPrompt(post) && Boolean(post.videoUrl);
      const videoUrl = isVideo && post.videoUrl ? getOptimizedVideoUrl(post.videoUrl) : '';
      const thumbUrl = post.imageUrl ? getOptimizedImageUrl(post.imageUrl, 1200) : `${baseUrl}/logo.png`;
      return {
        url: `${baseUrl}/${slug}`,
        lastModified: new Date(post.updatedAt || post.publishedAt || post.createdAt || '2026-12-01T00:00:00.000Z'),
        changeFrequency: 'weekly',
        priority: 0.9,
        ...(videoUrl
          ? {
              videos: [
                {
                  title: sanitizeSitemapXmlText(post.title),
                  thumbnail_loc: thumbUrl,
                  description: sanitizeSitemapXmlText(getPromptMetaDescription(post)),
                  content_loc: videoUrl,
                  publication_date: new Date(
                    post.publishedAt || post.createdAt || post.updatedAt || '2026-12-01T09:51:53.465Z'
                  ).toISOString(),
                  family_friendly: 'yes' as const,
                },
              ],
            }
          : {}),
      };
    });

  return [...corePages, ...promptUrls];
}

