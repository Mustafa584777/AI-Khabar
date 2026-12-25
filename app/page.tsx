import type { Metadata } from 'next';
import ReactDOM from 'react-dom';
import { ServerStorage } from '@/lib/server-storage';
import { HomeClientWrapper } from '@/components/public/HomeClientWrapper';
import { dedupeAndAssignUniqueSlugs, getPromptSlug, getOptimizedImageUrl } from '@/lib/utils';
import { isPromptVisibleOnFrontend } from '@/lib/post-visibility';
import { sanitizePostsForPublic } from '@/lib/pack-security';

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: {
    canonical: 'https://zeenaprompt.com',
  },
};

export default async function Page() {
  const rawPosts = await ServerStorage.getHomepagePosts();
  const categories = await ServerStorage.getAllCategories();
  const settings = await ServerStorage.getSettings();

  // Strict deduplication by ID while assigning unique numbered slugs and stripping locked paid pack promptText
  const posts = sanitizePostsForPublic(dedupeAndAssignUniqueSlugs(rawPosts));

  // Sort newest first deterministically to match PromptGrid default SSR order and preload top 2 hero cards
  const newestSorted = [...posts]
    .filter((p) => isPromptVisibleOnFrontend(p))
    .sort((a, b) => {
      const getTs = (p: typeof a) => {
        if (p.publishedAt) {
          const t = new Date(p.publishedAt).getTime();
          if (Number.isFinite(t) && t > 0) return t;
        }
        if (p.createdAt) {
          const t = new Date(p.createdAt).getTime();
          if (Number.isFinite(t) && t > 0) return t;
        }
        const match = typeof p.id === 'string' ? p.id.match(/^prompt-(\d{12,15})/) : null;
        if (match) {
          const ms = Number(match[1]);
          if (Number.isFinite(ms) && ms > 0) return ms;
        }
        if (p.updatedAt) {
          const t = new Date(p.updatedAt).getTime();
          if (Number.isFinite(t) && t > 0) return t;
        }
        return 0;
      };
      return getTs(b) - getTs(a);
    });

  for (let i = 0; i < Math.min(6, newestSorted.length); i++) {
    const img = newestSorted[i]?.imageUrl;
    if (img) {
      ReactDOM.preload(getOptimizedImageUrl(img, 360), {
        as: 'image',
        fetchPriority: i < 4 ? 'high' : 'auto',
      });
      if (i < 4) {
        ReactDOM.preload(getOptimizedImageUrl(img, 800), {
          as: 'image',
          fetchPriority: 'low',
        });
      }
    }
  }

  return (
    <>
      {/* Lightweight Semantic Crawl-Friendly Links for Search Engine Crawlers */}
      <div className="sr-only" aria-hidden="false">
        <h2>{settings?.heroHeadline || 'Trending Copy Paste AI Photo Prompts'}</h2>
        <p>{settings?.heroSubheadline || settings?.siteTagline || 'Discover and copy high-converting Midjourney, ChatGPT, Flux, and Stable Diffusion photo prompts.'}</p>

        <h2>Categories</h2>
        <ul>
          {categories.map((cat) => (
            <li key={cat.id}>
              <strong>{cat.name}</strong>: {cat.description}
            </li>
          ))}
        </ul>

        <h2>Latest AI Photo Prompts</h2>
        <ul>
          {newestSorted.map((post) => {
            const slug = getPromptSlug(post);
            return (
              <li key={post.id}>
                <a href={`/${slug}`}>{post.title}</a> — {post.category} ({post.aiTool})
              </li>
            );
          })}
        </ul>
      </div>

      <HomeClientWrapper
        initialPosts={newestSorted.slice(0, 16)}
        initialCategories={categories}
        initialSettings={settings}
      />
    </>
  );
}
