import type { Metadata } from 'next';
import ReactDOM from 'react-dom';
import { notFound } from 'next/navigation';
import { ServerStorage } from '@/lib/server-storage';
import { getPromptSlug, getPromptMetaDescription, getOptimizedImageUrl, getOptimizedVideoUrl } from '@/lib/utils';
import { isVideoPrompt } from '@/lib/post-visibility';
import { isPackPost, sanitizePackForPublic } from '@/lib/pack-security';
import { cache } from 'react';
import { DirectPromptLoader } from '@/components/public/DirectPromptLoader';

export const revalidate = 3600;
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ id: string }>;
}

const resolvePost = cache(async (id: string) => {
  let decodedId = id;
  try {
    decodedId = decodeURIComponent(id);
  } catch {}

  return (
    (await ServerStorage.getPostBySlug(decodedId)) ||
    (decodedId !== id ? await ServerStorage.getPostBySlug(id) : undefined)
  );
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await resolvePost(id);

  if (!post || post.status !== 'published') {
    return {
      title: 'Prompt Not Found | Trending Copy Paste Photo Prompts',
      description: 'The requested AI photo prompt was not found.',
      robots: { index: false, follow: false },
    };
  }

  const slug = getPromptSlug(post);
  const explicitSeoTitle = (post as any).seoTitle || (post as any).seo?.title;
  const rawTitle = (explicitSeoTitle && String(explicitSeoTitle).trim()) || post.title.trim();
  const hasActionHook = /\b(copy|paste|free)\b/i.test(rawTitle);
  const cleanTitle = explicitSeoTitle || hasActionHook
    ? rawTitle
    : rawTitle.length <= 36
      ? `${rawTitle} — Copy & Paste AI Prompt`
      : rawTitle.length <= 46
        ? `${rawTitle} — Copy & Paste`
        : rawTitle;
  const cleanDesc = getPromptMetaDescription(post);
  const pageUrl = `https://zeenaprompt.com/${slug}`;
  const isVideo = isVideoPrompt(post) && Boolean(post.videoUrl);
  const resolvedImageUrl = post.imageUrl ? getOptimizedImageUrl(post.imageUrl, 1200) : '';
  const resolvedVideoUrl = isVideo && post.videoUrl ? getOptimizedVideoUrl(post.videoUrl) : '';

  return {
    title: cleanTitle,
    description: cleanDesc,
    keywords: [
      post.title,
      post.category,
      ...(post.tags || []),
      isVideo ? 'ai video prompt' : 'ai photo prompt',
      'copy paste prompt',
      post.preferredAi ? `${post.preferredAi.toLowerCase()} prompt` : isVideo ? 'sora prompt' : 'chatgpt image prompt',
      post.preferredAi === 'Gemini' ? 'gemini photo editing prompt' : 'chatgpt photo prompt',
      'gemini prompt',
    ],
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: cleanTitle,
      description: cleanDesc,
      url: pageUrl,
      siteName: 'Trending Copy Paste Photo Prompts',
      type: resolvedVideoUrl ? 'video.other' : 'article',
      publishedTime: post.publishedAt || post.createdAt,
      modifiedTime: post.updatedAt || post.publishedAt || post.createdAt,
      images: resolvedImageUrl
        ? [
            {
              url: resolvedImageUrl,
              width: post.imageWidth || 1200,
              height: post.imageHeight || 1600,
              alt: post.imageAlt || post.title,
            },
          ]
        : undefined,
      videos: resolvedVideoUrl
        ? [
            {
              url: resolvedVideoUrl,
              type: /\.webm(?:[?#].*)?$/i.test(resolvedVideoUrl) ? 'video/webm' : 'video/mp4',
              width: post.imageWidth || 1080,
              height: post.imageHeight || 1920,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: cleanTitle,
      description: cleanDesc,
      images: resolvedImageUrl ? [resolvedImageUrl] : undefined,
    },
    robots: Boolean(
      post.isNoIndex ||
      (post as any).isNoIndex === 'true' ||
      post.parameters?.isNoIndex === true ||
      post.parameters?.isNoIndex === 'true' ||
      (post as any).seo?.noIndex ||
      (post as any).seo?.isNoIndex
    )
      ? {
          index: false,
          follow: false,
          'max-image-preview': 'large',
          'max-video-preview': -1,
          'max-snippet': -1,
        }
      : {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-video-preview': -1,
          'max-snippet': -1,
        },
  };
}

export default async function SinglePromptDetailPage({ params }: PageProps) {
  const { id } = await params;
  const post = await resolvePost(id);

  if (!post || post.status !== 'published') {
    notFound();
  }

  if (post.imageUrl) {
    ReactDOM.preload(getOptimizedImageUrl(post.imageUrl, 800), {
      as: 'image',
      fetchPriority: 'high',
    });
  }

  const slug = getPromptSlug(post);
  const pageUrl = `https://zeenaprompt.com/${slug}`;
  const isVideo = isVideoPrompt(post) && Boolean(post.videoUrl);
  const resolvedImageUrl = post.imageUrl ? getOptimizedImageUrl(post.imageUrl, 1200) : '';
  const resolvedVideoUrl = isVideo && post.videoUrl ? getOptimizedVideoUrl(post.videoUrl) : '';

  const isPack = isPackPost(post);
  const publicPost = sanitizePackForPublic(post);
  const packItemsForSchema = Array.isArray(publicPost.packItems) ? publicPost.packItems : [];

  // Structured Data Schema for Google (JSON-LD) - Strict NO AUTHOR
  const jsonLd = isPack
    ? {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: post.title,
        headline: post.title,
        description: post.seoDescription || post.seo?.metaDescription || post.articleContent || post.promptText,
        url: pageUrl,
        image: resolvedImageUrl || post.imageUrl || undefined,
        datePublished: post.publishedAt || post.createdAt,
        dateModified: post.updatedAt || post.publishedAt || post.createdAt,
        keywords: post.tags ? post.tags.join(', ') : undefined,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: packItemsForSchema.length,
          itemListOrder: 'https://schema.org/ItemListOrderAscending',
          itemListElement: packItemsForSchema.map((item, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: item.title,
            description: item.caption || item.imageAlt || item.title,
            image: item.imageUrl ? getOptimizedImageUrl(item.imageUrl, 1200) : resolvedImageUrl,
            url: `${pageUrl}#prompt-${idx + 1}`,
          })),
        },
        publisher: {
          '@type': 'Organization',
          name: 'Trending Copy Paste Photo Prompts',
          logo: {
            '@type': 'ImageObject',
            url: 'https://zeenaprompt.com/logo.png',
          },
        },
      }
    : post
      ? {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: post.title,
          headline: post.title,
          description: post.seoDescription || post.seo?.metaDescription || post.promptText,
          image: resolvedImageUrl || post.imageUrl || undefined,
          datePublished: post.publishedAt || post.createdAt,
          dateModified: post.updatedAt || post.publishedAt || post.createdAt,
          genre: post.category,
          keywords: post.tags ? post.tags.join(', ') : undefined,
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': pageUrl,
          },
          publisher: {
            '@type': 'Organization',
            name: 'Trending Copy Paste Photo Prompts',
            logo: {
              '@type': 'ImageObject',
              url: 'https://zeenaprompt.com/logo.png',
            },
          },
        }
      : null;

  const imageSchema = isPack
    ? {
        '@context': 'https://schema.org',
        '@type': 'ImageGallery',
        name: post.title,
        description: getPromptMetaDescription(post),
        url: pageUrl,
        image: resolvedImageUrl || post.imageUrl || undefined,
        hasPart: packItemsForSchema.map((item) => ({
          '@type': 'ImageObject',
          name: item.title,
          description: item.imageAlt || item.caption || item.title,
          contentUrl: item.imageUrl ? getOptimizedImageUrl(item.imageUrl, 1200) : resolvedImageUrl,
          caption: item.caption || item.title,
        })),
      }
    : resolvedImageUrl
      ? {
          '@context': 'https://schema.org',
          '@type': 'ImageObject',
          contentUrl: resolvedImageUrl,
          name: post.title,
          description: post.imageAlt || post.title,
          caption: post.title,
          representativeOfPage: !resolvedVideoUrl,
        }
      : null;

  const howToSchema =
    isPack && Array.isArray(post.howToSteps) && post.howToSteps.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: `How to use ${post.title}`,
          description: getPromptMetaDescription(post),
          step: post.howToSteps.map((text, idx) => ({
            '@type': 'HowToStep',
            position: idx + 1,
            text,
          })),
        }
      : null;

  const breadcrumbSchema = isPack
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://zeenaprompt.com/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: post.category || 'Prompt Packs',
            item: 'https://zeenaprompt.com/',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: pageUrl,
          },
        ],
      }
    : null;

  const videoSchema = resolvedVideoUrl
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: post.title,
        description: getPromptMetaDescription(post),
        contentUrl: resolvedVideoUrl,
        embedUrl: pageUrl,
        thumbnailUrl: [resolvedImageUrl || 'https://zeenaprompt.com/logo.png'],
        uploadDate: post.publishedAt || post.createdAt,
        inLanguage: 'en',
      }
    : null;

  const faqSchema =
    Array.isArray(post.faqs) && post.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: post.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        }
      : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {imageSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(imageSchema) }}
        />
      )}
      {howToSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
        />
      )}
      {breadcrumbSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        />
      )}
      {videoSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(videoSchema) }}
        />
      )}
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <DirectPromptLoader id={id} initialPost={publicPost} />
    </>
  );
}
