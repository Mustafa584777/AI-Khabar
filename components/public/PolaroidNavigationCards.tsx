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
      <div className="absolute inset-0 bg-gradient-to-br from-neutral-200 via-neutral-100 to-amber-50 dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-800 flex items-center justify-center p-4 text-center">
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

export const PolaroidNavigationCards = () => {
  const {
    posts,
    setSearchQuery,
    setSelectedCategory,
    setSelectedSort,
    recordSearchQuery,
    ensureFullCatalogLoaded,
  } = useApp();

  const { girlPost, couplePost } = useMemo(() => {
    const visibleImagePosts = posts
      .filter((p) => isPromptVisibleOnFrontend(p) && !isVideoPrompt(p) && Boolean(p.imageUrl))
      .sort((a, b) => getPostTimestamp(b) - getPostTimestamp(a));

    const isGirlPrompt = (p: PromptPost): boolean => {
      const genders = Array.isArray(p.preferredGender) ? p.preferredGender : [];
      if (genders.includes('female') && !genders.includes('male')) return true;
      const haystack = `${p.title || ''} ${(p.tags || []).join(' ')} ${p.category || ''}`.toLowerCase();
      return /\b(girl|girls|woman|women|female|saree|lehenga|bridal|bride|lady|queen)\b/.test(haystack);
    };

    const isCouplePrompt = (p: PromptPost): boolean => {
      const haystack = `${p.title || ''} ${(p.tags || []).join(' ')} ${p.promptText || ''}`.toLowerCase();
      return /\b(couple|couples|romantic|lovebirds|wedding couple)\b/.test(haystack);
    };

    const chosenGirl =
      visibleImagePosts.find((p) => isGirlPrompt(p)) ||
      visibleImagePosts[0] ||
      null;

    const chosenCouple =
      visibleImagePosts.find((p) => p.id !== chosenGirl?.id && isCouplePrompt(p)) ||
      visibleImagePosts.find((p) => p.id !== chosenGirl?.id) ||
      chosenGirl;

    return { girlPost: chosenGirl, couplePost: chosenCouple };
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

  if (!girlPost || !couplePost) {
    return null;
  }

  return (
    <div
      className="relative w-full max-w-3xl mx-auto my-5 sm:my-7 px-3 sm:px-6 py-6 sm:py-9 rounded-[28px] sm:rounded-[34px] bg-[#FFFBF5] dark:bg-neutral-900/55 border border-amber-950/[0.06] dark:border-neutral-800/80 overflow-hidden"
      aria-label="Featured prompt collections"
    >
      {/* Soft ambient depth glow tailored for both light cream & dark surfaces */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(230,0,35,0.05),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.04),transparent_70%)]"
      />

      <div className="relative flex items-center justify-center py-2 sm:py-3">
        {/* Left Polaroid Card — Taller Portrait, Counter-Clockwise Tilt */}
        <a
          href="#prompts-grid-section"
          onClick={(e) => handleNavigateCategory(e, 'girl')}
          aria-label="Explore Trending Girl AI Photo Prompts"
          className="group relative z-[1] hover:z-20 focus-visible:z-20 w-[55%] max-w-[215px] sm:w-[270px] sm:max-w-none md:w-[300px] shrink-0 bg-white p-2 sm:p-3 rounded-[20px] sm:rounded-[24px] shadow-[0_18px_38px_-10px_rgba(15,23,42,0.22),0_4px_12px_rgba(15,23,42,0.08)] dark:shadow-[0_24px_55px_-12px_rgba(0,0,0,0.8)] -rotate-[4deg] hover:rotate-0 focus-visible:rotate-0 hover:scale-[1.03] focus-visible:scale-[1.03] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E60023]"
        >
          <div className="relative w-full aspect-[3/4] rounded-[13px] sm:rounded-[16px] overflow-hidden bg-neutral-100 dark:bg-neutral-800">
            <PolaroidPhoto
              key={girlPost.id}
              post={girlPost}
              alt={girlPost.imageAlt || girlPost.title || 'Trending girl AI photo prompt'}
              sizes="(max-width: 640px) 220px, 300px"
              priority
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/30 via-black/10 to-transparent" />

            {/* Floating White Caption Bar */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 rounded-[10px] sm:rounded-[12px] bg-white/95 backdrop-blur-xs px-3 py-2 sm:px-4 sm:py-3 shadow-[0_6px_18px_rgba(0,0,0,0.14)] flex items-center justify-between gap-2 text-left">
              <span className="text-xs sm:text-[15px] font-bold tracking-tight text-neutral-900 truncate">
                Trending Girl
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-500 group-hover:text-[#E60023] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
            </div>
          </div>
        </a>

        {/* Right Polaroid Card — Wider Landscape, Clockwise Tilt, Overlapping Bottom-Right */}
        <a
          href="#prompts-grid-section"
          onClick={(e) => handleNavigateCategory(e, 'couple')}
          aria-label="Explore Couple AI Photo Prompts"
          className="group relative z-[2] hover:z-20 focus-visible:z-20 -ml-10 sm:-ml-14 md:-ml-16 mt-20 sm:mt-28 md:mt-32 w-[55%] max-w-[225px] sm:w-[295px] sm:max-w-none md:w-[330px] shrink-0 bg-white p-2 sm:p-3 rounded-[20px] sm:rounded-[24px] shadow-[0_20px_42px_-10px_rgba(15,23,42,0.26),0_6px_16px_rgba(15,23,42,0.1)] dark:shadow-[0_26px_60px_-10px_rgba(0,0,0,0.85)] rotate-[5deg] hover:rotate-0 focus-visible:rotate-0 hover:scale-[1.03] focus-visible:scale-[1.03] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E60023]"
        >
          <div className="relative w-full aspect-[4/3] rounded-[13px] sm:rounded-[16px] overflow-hidden bg-neutral-100 dark:bg-neutral-800">
            <PolaroidPhoto
              key={couplePost.id}
              post={couplePost}
              alt={couplePost.imageAlt || couplePost.title || 'Couple AI photo prompt'}
              sizes="(max-width: 640px) 230px, 330px"
              priority
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 via-black/10 to-transparent" />

            {/* Floating White Caption Bar */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 rounded-[10px] sm:rounded-[12px] bg-white/95 backdrop-blur-xs px-3 py-2 sm:px-4 sm:py-3 shadow-[0_6px_18px_rgba(0,0,0,0.14)] flex items-center justify-between gap-2 text-left">
              <span className="text-xs sm:text-[15px] font-bold tracking-tight text-neutral-900 truncate">
                Couple
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-500 group-hover:text-[#E60023] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
            </div>
          </div>
        </a>
      </div>
    </div>
  );
};
