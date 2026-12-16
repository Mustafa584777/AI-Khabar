'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { PromptPost } from '@/types/prompt';
import { isPromptVisibleOnFrontend, isVideoPrompt } from '@/lib/post-visibility';
import { getImageFallbackCandidates, getOptimizedImageUrl, getPromptSlug } from '@/lib/utils';

function getPostTimestamp(p: Partial<PromptPost>): number {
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
}

interface PolaroidPhotoProps {
  post: PromptPost;
  alt: string;
  sizes: string;
  priority?: boolean;
}

function PolaroidPhoto({ post, alt, sizes, priority = false }: PolaroidPhotoProps) {
  const candidates = useMemo(() => {
    const primary = getOptimizedImageUrl(post.imageUrl, 640);
    const fallbacks = getImageFallbackCandidates(post.imageUrl, getPromptSlug(post));
    return Array.from(new Set([primary, post.imageUrl, ...fallbacks].filter(Boolean)));
  }, [post]);

  const [candidateIdx, setCandidateIdx] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);

  const activeSrc = candidates[candidateIdx] || post.imageUrl;

  if (!activeSrc || hasFailed) {
    return (
      <div className="absolute inset-0 bg-gradient-to-br from-neutral-200 via-neutral-100 to-neutral-200 dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-800 flex items-center justify-center p-3 text-center">
        <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={activeSrc}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      referrerPolicy="no-referrer"
      className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transition-none"
      onError={() => {
        if (candidateIdx + 1 < candidates.length) {
          setCandidateIdx((prev) => prev + 1);
        } else {
          setHasFailed(true);
        }
      }}
    />
  );
}

interface PolaroidItemConfig {
  id: string;
  label: string;
  searchTerm: string;
  ariaLabel: string;
  post: PromptPost;
  aspectClass: string;
  cardClass: string;
  sizes: string;
  priority?: boolean;
}

export const PolaroidNavigationCards = () => {
  const {
    posts,
    setSearchQuery,
    setSelectedCategory,
    setSelectedSort,
    recordSearchQuery,
    ensureFullCatalogLoaded,
  } = useApp();

  const cards = useMemo<PolaroidItemConfig[]>(() => {
    const visibleImagePosts = posts
      .filter((p) => isPromptVisibleOnFrontend(p) && !isVideoPrompt(p) && Boolean(p.imageUrl))
      .sort((a, b) => getPostTimestamp(b) - getPostTimestamp(a));

    if (visibleImagePosts.length === 0) return [];

    const usedIds = new Set<string>();

    const pickUnused = (predicate: (p: PromptPost) => boolean): PromptPost | undefined => {
      const match = visibleImagePosts.find((p) => !usedIds.has(p.id) && predicate(p));
      const picked = match || visibleImagePosts.find((p) => !usedIds.has(p.id)) || visibleImagePosts[0];
      if (picked?.id) usedIds.add(picked.id);
      return picked;
    };

    const girlPost = pickUnused((p) => {
      const genders = Array.isArray(p.preferredGender) ? p.preferredGender : [];
      if (genders.includes('female') && !genders.includes('male')) return true;
      const haystack = `${p.title || ''} ${(p.tags || []).join(' ')} ${p.category || ''}`.toLowerCase();
      return /\b(girl|girls|woman|women|female|saree|lehenga|bridal|bride|lady|queen)\b/.test(haystack);
    });

    const couplePost = pickUnused((p) => {
      const haystack = `${p.title || ''} ${(p.tags || []).join(' ')} ${p.promptText || ''}`.toLowerCase();
      return /\b(couple|couples|romantic|lovebirds|wedding couple)\b/.test(haystack);
    });

    const instaPost = pickUnused((p) => {
      const haystack = `${p.category || ''} ${p.title || ''} ${(p.tags || []).join(' ')} ${p.promptText || ''}`.toLowerCase();
      return /instagram/.test(haystack);
    });

    const illustrationPost = pickUnused((p) => {
      const haystack = `${p.category || ''} ${p.title || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
      return /illustration|digital art|collage|engraved|anime|sketch|artwork/.test(haystack);
    });

    const boysPost = pickUnused((p) => {
      const genders = Array.isArray(p.preferredGender) ? p.preferredGender : [];
      if (genders.includes('male') && !genders.includes('female')) return true;
      const haystack = `${p.title || ''} ${(p.tags || []).join(' ')} ${p.category || ''}`.toLowerCase();
      return /\b(boy|boys|man|men|male)\b/.test(haystack);
    });

    if (!girlPost || !couplePost || !instaPost || !illustrationPost || !boysPost) {
      return [];
    }

    return [
      {
        id: 'trending-girl',
        label: 'Trending Girl',
        searchTerm: 'girl',
        ariaLabel: 'Explore Trending Girl AI Photo Prompts',
        post: girlPost,
        aspectClass: 'aspect-[3/4]',
        cardClass:
          'z-[1] w-[48%] max-w-[172px] sm:w-[210px] sm:max-w-none md:w-[162px] lg:w-[186px] -rotate-[4deg]',
        sizes: '(max-width: 640px) 172px, (max-width: 1024px) 180px, 190px',
        priority: true,
      },
      {
        id: 'couple',
        label: 'Couple',
        searchTerm: 'couple',
        ariaLabel: 'Explore Couple AI Photo Prompts',
        post: couplePost,
        aspectClass: 'aspect-[4/3]',
        cardClass:
          'z-[3] -ml-8 sm:-ml-10 md:-ml-9 lg:-ml-10 mt-14 sm:mt-16 md:mt-20 w-[50%] max-w-[180px] sm:w-[230px] sm:max-w-none md:w-[178px] lg:w-[206px] rotate-[5deg]',
        sizes: '(max-width: 640px) 180px, (max-width: 1024px) 190px, 210px',
        priority: true,
      },
      {
        id: 'instagram-trend',
        label: 'Instagram Trend',
        searchTerm: 'Instagram',
        ariaLabel: 'Explore Instagram Trend AI Photo Prompts',
        post: instaPost,
        aspectClass: 'aspect-[3/4]',
        cardClass:
          'z-[2] mt-4 sm:mt-6 md:mt-0 md:-ml-9 lg:-ml-10 w-[36%] max-w-[140px] sm:w-[195px] sm:max-w-none md:w-[162px] lg:w-[186px] -rotate-[3deg]',
        sizes: '(max-width: 640px) 140px, (max-width: 1024px) 180px, 190px',
      },
      {
        id: 'digital-illustration',
        label: 'Digital Illustration',
        searchTerm: 'illustration',
        ariaLabel: 'Explore Digital Illustration AI Photo Prompts',
        post: illustrationPost,
        aspectClass: 'aspect-[4/3]',
        cardClass:
          'z-[4] -ml-6 sm:-ml-8 md:-ml-9 lg:-ml-10 mt-12 sm:mt-14 md:mt-20 w-[39%] max-w-[152px] sm:w-[215px] sm:max-w-none md:w-[178px] lg:w-[206px] rotate-[4deg]',
        sizes: '(max-width: 640px) 152px, (max-width: 1024px) 190px, 210px',
      },
      {
        id: 'boys-prompt',
        label: 'Boys Prompt',
        searchTerm: 'boy',
        ariaLabel: 'Explore Boys Prompt AI Photo Prompts',
        post: boysPost,
        aspectClass: 'aspect-[3/4]',
        cardClass:
          'z-[2] -ml-6 sm:-ml-8 md:-ml-9 lg:-ml-10 mt-3 sm:mt-5 md:mt-2 w-[36%] max-w-[140px] sm:w-[195px] sm:max-w-none md:w-[162px] lg:w-[186px] -rotate-[4deg]',
        sizes: '(max-width: 640px) 140px, (max-width: 1024px) 180px, 190px',
      },
    ];
  }, [posts]);

  const handleNavigateCategory = (e: React.MouseEvent<HTMLAnchorElement>, query: string) => {
    e.preventDefault();
    recordSearchQuery(query);
    setSelectedCategory('all');
    setSelectedSort('newest');
    setSearchQuery(query);
    void ensureFullCatalogLoaded();

    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const target =
          document.getElementById('categories-filter-bar') ||
          document.getElementById('prompts-grid-section');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 80);
    }
  };

  if (cards.length === 0) {
    return null;
  }

  return (
    <nav
      className="relative w-full mx-auto my-5 sm:my-7 py-4 sm:py-6 overflow-x-clip"
      aria-label="Featured prompt collections"
    >
      <div className="relative flex flex-wrap md:flex-nowrap items-center justify-center px-2 sm:px-4">
        {cards.map((card, index) => (
          <React.Fragment key={card.id}>
            {index === 2 && <div className="basis-full h-0 md:hidden" aria-hidden="true" />}
            <a
              href="#prompts-grid-section"
              onClick={(e) => handleNavigateCategory(e, card.searchTerm)}
              aria-label={card.ariaLabel}
              className={`group relative ${card.cardClass} shrink-0 bg-white p-2 sm:p-2.5 lg:p-3 rounded-[18px] sm:rounded-[22px] lg:rounded-[24px] shadow-[0_16px_34px_-10px_rgba(15,23,42,0.22),0_4px_12px_rgba(15,23,42,0.08)] dark:shadow-[0_22px_50px_-12px_rgba(0,0,0,0.85)] hover:rotate-0 focus-visible:rotate-0 hover:scale-[1.03] focus-visible:scale-[1.03] hover:z-20 focus-visible:z-20 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E60023]`}
            >
              <div
                className={`relative w-full ${card.aspectClass} rounded-[12px] sm:rounded-[14px] lg:rounded-[16px] overflow-hidden bg-neutral-100 dark:bg-neutral-800`}
              >
                <PolaroidPhoto
                  key={card.post.id}
                  post={card.post}
                  alt={card.post.imageAlt || card.post.title || card.label}
                  sizes={card.sizes}
                  priority={card.priority}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 via-black/10 to-transparent" />

                {/* Floating White Caption Bar */}
                <div className="absolute bottom-2 left-2 right-2 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 lg:bottom-3 lg:left-3 lg:right-3 rounded-[9px] sm:rounded-[11px] lg:rounded-[12px] bg-white/95 backdrop-blur-xs px-2.5 py-1.5 sm:px-3 sm:py-2 lg:px-3.5 lg:py-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.14)] flex items-center justify-between gap-1.5 text-left">
                  <span className="text-[11px] sm:text-xs lg:text-sm font-bold tracking-tight text-neutral-900 truncate">
                    {card.label}
                  </span>
                  <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-neutral-500 group-hover:text-[#E60023] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </div>
              </div>
            </a>
          </React.Fragment>
        ))}
      </div>
    </nav>
  );
};
