'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { PromptPost } from '@/types/prompt';
import { isPromptVisibleOnFrontend, isVideoPrompt } from '@/lib/post-visibility';
import { getImageFallbackCandidates, getOptimizedImageUrl, getPromptSlug } from '@/lib/utils';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T extends { id: string }>(items: T[], seed: number): T[] {
  return [...items].sort((a, b) => {
    const ha = hashString(`${seed}:${a.id}`);
    const hb = hashString(`${seed}:${b.id}`);
    return ha - hb;
  });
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
      <div className="w-full aspect-[4/5] bg-gradient-to-br from-neutral-200 via-neutral-100 to-neutral-200 dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-800 flex items-center justify-center p-3 text-center">
        <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[4/5] overflow-hidden">
      <Image
        src={activeSrc}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        referrerPolicy="no-referrer"
        className="object-cover object-top transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transition-none"
        onError={() => {
          if (candidateIdx + 1 < candidates.length) {
            setCandidateIdx((prev) => prev + 1);
          } else {
            setHasFailed(true);
          }
        }}
      />
    </div>
  );
}

interface PolaroidItemConfig {
  id: string;
  label: string;
  searchTerm: string;
  ariaLabel: string;
  post: PromptPost;
  cardClass: string;
  captionClass: string;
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

  // Generate a fresh random seed on every client mount/reload (null during SSR to prevent hydration mismatch)
  const [shuffleSeed, setShuffleSeed] = useState<number | null>(null);

  useEffect(() => {
    setShuffleSeed(Math.floor(Math.random() * 0xffffffff) + 1);

    // Lazily load full prompt catalog so random picks draw from all published prompts
    // (including all Instagram Trend & Digital Illustration posts) without blocking initial paint
    const timer = window.setTimeout(() => {
      void ensureFullCatalogLoaded();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [ensureFullCatalogLoaded]);

  const cards = useMemo<PolaroidItemConfig[]>(() => {
    const rawVisible = posts.filter(
      (p) => isPromptVisibleOnFrontend(p) && !isVideoPrompt(p) && Boolean(p.imageUrl)
    );

    if (rawVisible.length === 0) return [];

    // Use stable order for SSR/hydration, then randomize across every prompt on each reload
    const pool = shuffleSeed === null ? rawVisible : seededShuffle(rawVisible, shuffleSeed);
    const usedIds = new Set<string>();

    const pickUnused = (
      predicate: (p: PromptPost) => boolean,
      allowFallback = true
    ): PromptPost | undefined => {
      const match = pool.find((p) => !usedIds.has(p.id) && predicate(p));
      const picked =
        match ||
        (allowFallback
          ? pool.find((p) => !usedIds.has(p.id)) || pool[0]
          : undefined);
      if (picked?.id) usedIds.add(picked.id);
      return picked;
    };

    // Pick Instagram Trend FIRST and STRICTLY from the "Instagram Trend" category only
    const instaPost = pickUnused(
      (p) => (p.category || '').trim().toLowerCase() === 'instagram trend',
      false
    );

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
        cardClass:
          'z-[1] w-[46%] max-w-[196px] sm:w-[215px] sm:max-w-none md:w-[166px] lg:w-[196px] -rotate-[4deg]',
        captionClass:
          'text-[11px] sm:text-xs lg:text-[13px] px-2 py-1.5 sm:px-3 sm:py-2 lg:py-2.5',
        sizes: '(max-width: 640px) 196px, (max-width: 1024px) 185px, 200px',
        priority: true,
      },
      {
        id: 'couple',
        label: 'Couple',
        searchTerm: 'couple',
        ariaLabel: 'Explore Couple AI Photo Prompts',
        post: couplePost,
        cardClass:
          'z-[3] -ml-6 sm:-ml-8 md:-ml-10 lg:-ml-11 mt-5 sm:mt-8 md:mt-12 w-[46%] max-w-[196px] sm:w-[215px] sm:max-w-none md:w-[172px] lg:w-[200px] rotate-[5deg]',
        captionClass:
          'text-[11px] sm:text-xs lg:text-[13px] px-2 py-1.5 sm:px-3 sm:py-2 lg:py-2.5',
        sizes: '(max-width: 640px) 196px, (max-width: 1024px) 185px, 205px',
        priority: true,
      },
      {
        id: 'instagram-trend',
        label: 'Instagram Trend',
        searchTerm: 'Instagram',
        ariaLabel: 'Explore Instagram Trend AI Photo Prompts',
        post: instaPost,
        cardClass:
          'z-[2] mt-1 sm:mt-3 md:mt-0 md:-ml-10 lg:-ml-11 w-[35.5%] max-w-[152px] sm:w-[185px] sm:max-w-none md:w-[166px] lg:w-[196px] -rotate-[3deg]',
        captionClass:
          'text-[9.5px] sm:text-[11px] lg:text-[13px] px-1.5 py-1.5 sm:px-2.5 sm:py-2 lg:px-3 lg:py-2.5',
        sizes: '(max-width: 640px) 152px, (max-width: 1024px) 185px, 200px',
      },
      {
        id: 'digital-illustration',
        label: 'Digital Illustration',
        searchTerm: 'illustration',
        ariaLabel: 'Explore Digital Illustration AI Photo Prompts',
        post: illustrationPost,
        cardClass:
          'z-[4] -ml-3.5 sm:-ml-5 md:-ml-10 lg:-ml-11 mt-5 sm:mt-8 md:mt-12 w-[35.5%] max-w-[152px] sm:w-[185px] sm:max-w-none md:w-[172px] lg:w-[200px] rotate-[4deg]',
        captionClass:
          'text-[9.5px] sm:text-[11px] lg:text-[13px] px-1.5 py-1.5 sm:px-2.5 sm:py-2 lg:px-3 lg:py-2.5',
        sizes: '(max-width: 640px) 152px, (max-width: 1024px) 185px, 205px',
      },
      {
        id: 'boys-prompt',
        label: 'Boys Prompt',
        searchTerm: 'boy',
        ariaLabel: 'Explore Boys Prompt AI Photo Prompts',
        post: boysPost,
        cardClass:
          'z-[5] md:z-[2] -ml-3.5 sm:-ml-5 md:-ml-10 lg:-ml-11 mt-1 sm:mt-3 md:mt-2 w-[35.5%] max-w-[152px] sm:w-[185px] sm:max-w-none md:w-[166px] lg:w-[196px] -rotate-[3deg]',
        captionClass:
          'text-[9.5px] sm:text-[11px] lg:text-[13px] px-1.5 py-1.5 sm:px-2.5 sm:py-2 lg:px-3 lg:py-2.5',
        sizes: '(max-width: 640px) 152px, (max-width: 1024px) 185px, 200px',
      },
    ];
  }, [posts, shuffleSeed]);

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
      className="relative w-full mx-auto my-5 sm:my-7 py-3 sm:py-6 overflow-x-clip"
      aria-label="Featured prompt collections"
    >
      <div className="relative flex flex-wrap md:flex-nowrap items-center justify-center px-1 sm:px-3">
        {cards.map((card, index) => (
          <React.Fragment key={card.id}>
            {/* Keep mobile strictly to 2 rows: Row 1 (2 cards), Row 2 (3 cards) */}
            {index === 2 && (
              <div className="basis-full h-0 md:hidden" aria-hidden="true" />
            )}
            <a
              href="#prompts-grid-section"
              onClick={(e) => handleNavigateCategory(e, card.searchTerm)}
              aria-label={card.ariaLabel}
              className={`group relative ${card.cardClass} shrink-0 bg-white p-1.5 sm:p-2.5 lg:p-3 rounded-[18px] sm:rounded-[22px] lg:rounded-[24px] shadow-[0_16px_34px_-10px_rgba(15,23,42,0.22),0_4px_12px_rgba(15,23,42,0.08)] dark:shadow-[0_22px_50px_-12px_rgba(0,0,0,0.85)] hover:rotate-0 focus-visible:rotate-0 hover:scale-[1.03] focus-visible:scale-[1.03] hover:z-20 focus-visible:z-20 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E60023]`}
            >
              <div className="relative w-full rounded-[12px] sm:rounded-[14px] lg:rounded-[16px] overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                <PolaroidPhoto
                  key={card.post.id}
                  post={card.post}
                  alt={card.post.imageAlt || card.post.title || card.label}
                  sizes={card.sizes}
                  priority={card.priority}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 via-black/10 to-transparent" />

                {/* Floating White Caption Bar — full unclipped label */}
                <div
                  className={`absolute bottom-1.5 left-1.5 right-1.5 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 rounded-[9px] sm:rounded-[11px] lg:rounded-[12px] bg-white/95 backdrop-blur-xs shadow-[0_6px_18px_rgba(0,0,0,0.14)] flex items-center justify-between gap-0.5 sm:gap-1 text-left ${card.captionClass}`}
                >
                  <span className="font-bold leading-tight tracking-tight text-neutral-900">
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
