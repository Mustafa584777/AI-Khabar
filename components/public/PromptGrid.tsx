'use client';

import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import { PromptCard } from './PromptCard';
import { PromptGridSkeleton } from './PromptCardSkeleton';
import { SearchX, Filter, Loader2, Sparkles, Wand2, Video } from 'lucide-react';
import { PromptPost } from '@/types/prompt';
import { PersonalizationEngine } from '@/lib/personalization';
import { getPromptSlug, detectPostAspectRatio } from '@/lib/utils';
import { isPromptVisibleOnFrontend, isVideoPrompt } from '@/lib/post-visibility';
import { prepareViewportPromptCards, getCachedImageAspectRatio } from '@/lib/viewport-cache';

const INITIAL_BATCH_SIZE = 10;
const SCROLL_BATCH_SIZE = 20;

function seededHash(seed: number, id: string): number {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export const PromptGrid = () => {
  const {
    posts,
    isLoadingPosts,
    searchQuery,
    setSearchQuery,
    aiSearchResults,
    isAiSearching,
    selectedCategory,
    setSelectedCategory,
    selectedTool,
    setSelectedTool,
    selectedSort,
    discoverySeed,
    tasteProfile,
    bookmarkedIds,
    isAiSearchEnabled,
    setIsAiSearchEnabled,
    aiSearchRemaining,
    isProUser,
    planTier,
    setIsProCheckoutModalOpen,
    showToast,
    userAccount,
    openAuthModal,
    ensureFullCatalogLoaded,
    isFullCatalogLoaded,
    isCatalogLoading,
    catalogLoadError,
  } = useApp();

  const activeSeed = discoverySeed || 1;
  const currentFilterKey = `${searchQuery}_${selectedCategory}_${selectedTool}_${selectedSort}_${tasteProfile.genderVibe}_${activeSeed}`;
  const [displayedCount, setDisplayedCount] = useState<number>(INITIAL_BATCH_SIZE);
  const [prevFilterKey, setPrevFilterKey] = useState<string>(currentFilterKey);
  const [columnCount, setColumnCount] = useState<number>(2);
  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});
  const bottomSentinelRef = useRef<HTMLDivElement>(null);

  // Sync column count strictly to CSS viewport breakpoints (2 / 3 / 4 / 5 columns)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqXl = window.matchMedia('(min-width: 1280px)');
    const mqLg = window.matchMedia('(min-width: 1024px)');
    const mqSm = window.matchMedia('(min-width: 640px)');

    const updateCols = () => {
      if (mqXl.matches) setColumnCount(5);
      else if (mqLg.matches) setColumnCount(4);
      else if (mqSm.matches) setColumnCount(3);
      else setColumnCount(2);
    };

    updateCols();
    mqXl.addEventListener('change', updateCols);
    mqLg.addEventListener('change', updateCols);
    mqSm.addEventListener('change', updateCols);
    return () => {
      mqXl.removeEventListener('change', updateCols);
      mqLg.removeEventListener('change', updateCols);
      mqSm.removeEventListener('change', updateCols);
    };
  }, []);

  const handleAspectRatioResolved = useCallback((postId: string, heightOverWidth: number) => {
    if (!postId || !isFinite(heightOverWidth) || heightOverWidth <= 0) return;
    setMeasuredRatios((prev) => {
      const existing = prev[postId];
      if (existing && Math.abs(existing - heightOverWidth) < 0.01) return prev;
      return { ...prev, [postId]: heightOverWidth };
    });
  }, []);

  // Reset pagination if filter key changed during render
  if (currentFilterKey !== prevFilterKey) {
    setPrevFilterKey(currentFilterKey);
    setDisplayedCount(INITIAL_BATCH_SIZE);
  }

  // Proactively load full catalog when filters/search are active or initial feed starts scrolling
  useEffect(() => {
    const hasActiveFilter =
      Boolean(searchQuery.trim()) ||
      (selectedCategory !== 'all' && selectedCategory !== '') ||
      (selectedTool !== 'all' && selectedTool !== '') ||
      selectedSort !== 'random';

    if (hasActiveFilter || !isFullCatalogLoaded) {
      void ensureFullCatalogLoaded();
    }
  }, [searchQuery, selectedCategory, selectedTool, selectedSort, isFullCatalogLoaded, ensureFullCatalogLoaded]);

  // Filter only published posts for the public directory and strictly deduplicate with deterministic ordering
  const filteredPosts = useMemo(() => {
    let list = posts.filter((p) => isPromptVisibleOnFrontend(p));

    if (selectedCategory === 'video-prompts') {
      list = list.filter((p) => isVideoPrompt(p));
    } else if (selectedCategory && selectedCategory !== 'all' && selectedCategory !== 'latest') {
      list = list.filter(
        (p) => p.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    if (selectedTool && selectedTool !== 'all') {
      list = list.filter(
        (p) => (p.aiTool || p.preferredAi || '').toLowerCase() === selectedTool.toLowerCase()
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const hasAiMatches = aiSearchResults && aiSearchResults.query.toLowerCase() === q;
      const matchedIds = hasAiMatches ? new Set(aiSearchResults.matchedPostIds) : new Set<string>();
      const expandedTerms = hasAiMatches
        ? [
            aiSearchResults.correctedQuery.toLowerCase(),
            ...aiSearchResults.expandedKeywords.map((k) => k.toLowerCase()),
          ]
        : [];

      list = list.filter((p) => {
        // Direct ID match from Gemini AI semantic search
        if (matchedIds.has(p.id)) return true;

        // Exact query match on title, prompt text, category, tool, or tags
        const titleMatch = p.title?.toLowerCase().includes(q);
        const promptMatch = p.promptText?.toLowerCase().includes(q);
        const catMatch = p.category?.toLowerCase().includes(q);
        const toolMatch = p.aiTool?.toLowerCase().includes(q);
        const tagMatch = p.tags?.some((t) => t.toLowerCase().includes(q));

        if (titleMatch || promptMatch || catMatch || toolMatch || tagMatch) {
          return true;
        }

        // Expanded semantic synonyms from Gemini
        if (expandedTerms.length > 0) {
          const title = p.title?.toLowerCase() || '';
          const prompt = p.promptText?.toLowerCase() || '';
          const tags = Array.isArray(p.tags) ? p.tags.map((t) => t.toLowerCase()) : [];
          return expandedTerms.some(
            (term) =>
              term.length >= 3 &&
              (title.includes(term) || prompt.includes(term) || tags.some((t) => t.includes(term)))
          );
        }

        return false;
      });

      // If AI produced ordered matchedPostIds, sort by relevance ranking
      if (hasAiMatches && aiSearchResults.matchedPostIds.length > 0) {
        const orderMap = new Map<string, number>();
        aiSearchResults.matchedPostIds.forEach((id, index) => orderMap.set(id, index));
        list = [...list].sort((a, b) => {
          const rankA = orderMap.has(a.id) ? orderMap.get(a.id)! : 9999;
          const rankB = orderMap.has(b.id) ? orderMap.get(b.id)! : 9999;
          return rankA - rankB;
        });
      }
    }

    // Helper to extract reliable numeric timestamp for every post
    const getPostTimestamp = (p: PromptPost): number => {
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

    // Robust multi-criteria sort pipeline
    const hasAiMatches = Boolean(
      searchQuery.trim() &&
      aiSearchResults &&
      aiSearchResults.query.toLowerCase() === searchQuery.toLowerCase().trim() &&
      aiSearchResults.matchedPostIds.length > 0
    );

    if (hasAiMatches && selectedSort === 'random') {
      // Default sort for AI semantic search queries
      const orderMap = new Map<string, number>();
      aiSearchResults!.matchedPostIds.forEach((id, index) => orderMap.set(id, index));
      list = [...list].sort((a, b) => {
        const rankA = orderMap.has(a.id) ? orderMap.get(a.id)! : 9999;
        const rankB = orderMap.has(b.id) ? orderMap.get(b.id)! : 9999;
        return rankA - rankB;
      });
    } else if (
      selectedSort === 'newest' ||
      (selectedCategory === 'latest' && selectedSort === 'random')
    ) {
      list = [...list].sort((a, b) => {
        const timeB = getPostTimestamp(b);
        const timeA = getPostTimestamp(a);
        if (timeB !== timeA) return timeB - timeA;
        return (b.createdAt || '').localeCompare(a.createdAt || '') || b.id.localeCompare(a.id);
      });
    } else if (selectedSort === 'oldest') {
      list = [...list].sort((a, b) => {
        const timeB = getPostTimestamp(b);
        const timeA = getPostTimestamp(a);
        if (timeB !== timeA) return timeA - timeB;
        return (a.createdAt || '').localeCompare(b.createdAt || '') || a.id.localeCompare(b.id);
      });
    } else if (selectedSort === 'most-copied') {
      list = [...list].sort((a, b) => {
        const diff = (b.copiesCount || 0) - (a.copiesCount || 0);
        if (diff !== 0) return diff;
        return getPostTimestamp(b) - getPostTimestamp(a);
      });
    } else if (selectedSort === 'most-liked') {
      list = [...list].sort((a, b) => {
        const diff = (b.likesCount || 0) - (a.likesCount || 0);
        if (diff !== 0) return diff;
        return getPostTimestamp(b) - getPostTimestamp(a);
      });
    } else if (selectedSort === 'most-popular') {
      list = [...list].sort((a, b) => {
        const diff = (b.viewsCount || 0) - (a.viewsCount || 0);
        if (diff !== 0) return diff;
        return getPostTimestamp(b) - getPostTimestamp(a);
      });
    } else if (selectedSort === 'trending') {
      list = [...list].sort((a, b) => {
        const scoreB = (b.copiesCount || 0) * 2 + (b.likesCount || 0) * 1.5 + (b.viewsCount || 0) * 0.1;
        const scoreA = (a.copiesCount || 0) * 2 + (a.likesCount || 0) * 1.5 + (a.viewsCount || 0) * 0.1;
        const diff = scoreB - scoreA;
        if (diff !== 0) return diff;
        return getPostTimestamp(b) - getPostTimestamp(a);
      });
    } else if (activeSeed !== 0) {
      if (selectedCategory === 'video-prompts' && selectedSort === 'random') {
        // Video prompts in default view: sort newest first so fresh video prompts show on top
        list = [...list].sort((a, b) => {
          const timeB = getPostTimestamp(b);
          const timeA = getPostTimestamp(a);
          if (timeB !== timeA) return timeB - timeA;
          return (b.createdAt || '').localeCompare(a.createdAt || '') || b.id.localeCompare(a.id);
        });
      } else {
        // Default discovery order: randomized per visit / reshuffled on demand
        list = [...list].sort(
          (a, b) => seededHash(activeSeed, a.id) - seededHash(activeSeed, b.id)
        );
      }
    }

    // Strict deduplication by post ID AND canonical slug to prevent any duplicate prompts from ever showing
    const seenIds = new Set<string>();
    const seenSlugs = new Set<string>();
    const uniqueList: PromptPost[] = [];

    for (const item of list) {
      if (!item || !item.id) continue;
      const slug = getPromptSlug(item);
      if (!seenIds.has(item.id) && !seenSlugs.has(slug)) {
        seenIds.add(item.id);
        seenSlugs.add(slug);
        uniqueList.push(item);
      }
    }

    return uniqueList;
  }, [posts, selectedCategory, selectedTool, searchQuery, selectedSort, aiSearchResults, activeSeed]);

  // Infinite Scroll: Dual-Layer (IntersectionObserver + Scroll Window Event) + Full Catalog Lazy Hydration
  useEffect(() => {
    if (isLoadingPosts) return;

    const loadNextBatch = () => {
      void ensureFullCatalogLoaded();
      setDisplayedCount((prev) => {
        if (prev < filteredPosts.length) {
          return Math.min(prev + SCROLL_BATCH_SIZE, filteredPosts.length);
        }
        return prev;
      });
    };

    const sentinel = bottomSentinelRef.current;
    let observer: IntersectionObserver | null = null;

    if (sentinel) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            loadNextBatch();
          }
        },
        { rootMargin: '900px 0px' }
      );
      observer.observe(sentinel);
    }

    const handleWindowScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset;
      if (scrollY > 80) {
        void ensureFullCatalogLoaded();
      }
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      if (scrollY + windowHeight >= documentHeight - 1100) {
        loadNextBatch();
      }
    };

    window.addEventListener('scroll', handleWindowScroll, { passive: true });

    // If sentinel is already within viewport right after catalog expands, advance batch immediately
    if (sentinel) {
      const rect = sentinel.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 900 && displayedCount < filteredPosts.length) {
        loadNextBatch();
      }
    }

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', handleWindowScroll);
    };
  }, [filteredPosts.length, displayedCount, isLoadingPosts, isFullCatalogLoaded, ensureFullCatalogLoaded]);

  const visiblePosts = filteredPosts.slice(0, displayedCount);
  const hasMoreLoaded = displayedCount < filteredPosts.length;
  const stillExpectingFullCatalog = !isFullCatalogLoaded;
  const hasMore = hasMoreLoaded || stillExpectingFullCatalog;

  useEffect(() => {
    if (visiblePosts.length === 0) return;
    prepareViewportPromptCards(visiblePosts, 10);
  }, [visiblePosts]);

  // Continuous shortest-column greedy masonry eliminates all empty gaps at batch boundaries or mixed ratios
  const masonryColumns = useMemo(() => {
    const cols: { post: PromptPost; globalIndex: number }[][] = Array.from(
      { length: columnCount },
      () => []
    );
    const colHeights = new Array<number>(columnCount).fill(0);

    visiblePosts.forEach((post, globalIndex) => {
      let shortestCol = 0;
      for (let c = 1; c < columnCount; c++) {
        if (colHeights[c] < colHeights[shortestCol]) {
          shortestCol = c;
        }
      }

      cols[shortestCol].push({ post, globalIndex });

      // Estimate normalized height (height / width) + uniform card spacing factor using true image ratio
      let heightFactor = measuredRatios[post.id];
      if (!heightFactor) {
        const ratioStr =
          (post.imageUrl ? getCachedImageAspectRatio(post.imageUrl) : null) ||
          detectPostAspectRatio(post);
        const parts = ratioStr.split('/').map((n) => Number(n.trim()));
        if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
          heightFactor = parts[1] / parts[0];
        } else {
          heightFactor = 4 / 3;
        }
      }
      colHeights[shortestCol] += Math.min(Math.max(heightFactor, 0.4), 2.5) + 0.08;
    });

    return cols;
  }, [visiblePosts, columnCount, measuredRatios]);

  const totalPublishedCount = useMemo(() => {
    return posts.filter((p) => isPromptVisibleOnFrontend(p)).length;
  }, [posts]);

  return (
    <main id="prompts-grid-section" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 scroll-mt-20">
      {/* Gemini AI Smart Search Results Header */}
      {searchQuery.trim() && (
        <div className="mb-6 p-4 sm:p-5 rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#E60023] via-rose-500 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-red-500/20 relative overflow-hidden">
              {isAiSearching ? (
                <div className="w-7 h-7 rounded-full overflow-hidden animate-spin flex items-center justify-center bg-white/20 p-0.5">
                  <Image src="/logo.png" alt="Logo" width={28} height={28} unoptimized className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#E60023] dark:text-red-400">
                  AI Visual Search
                </span>
                {aiSearchResults?.isAiPowered && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800">
                    Semantic Match
                  </span>
                )}
                {isAiSearching && (
                  <span className="text-[11px] text-neutral-400 dark:text-neutral-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E60023] animate-ping" />
                    Analyzing concepts...
                  </span>
                )}
              </div>

              <div className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white">
                {aiSearchResults?.correctedQuery &&
                aiSearchResults.correctedQuery.toLowerCase() !== searchQuery.trim().toLowerCase() ? (
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span>Showing results for</span>
                    <span className="text-[#E60023] font-extrabold">
                      &ldquo;{aiSearchResults.correctedQuery}&rdquo;
                    </span>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400 font-normal">
                      (interpreted from &ldquo;{searchQuery}&rdquo;)
                    </span>
                  </div>
                ) : (
                  <span>
                    Results for &ldquo;{searchQuery}&rdquo; ({filteredPosts.length} prompts)
                  </span>
                )}
              </div>

              {aiSearchResults?.explanation && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-2xl">
                  {aiSearchResults.explanation}
                </p>
              )}

              {aiSearchResults?.expandedKeywords && aiSearchResults.expandedKeywords.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-neutral-400">Concepts:</span>
                  {aiSearchResults.expandedKeywords.slice(0, 5).map((kw) => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-[10px] font-medium text-neutral-600 dark:text-neutral-400"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="self-end sm:self-center px-4 py-2 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-bold transition-all shrink-0"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Visual Prompt Grid or Loading Skeleton */}
      {isLoadingPosts && posts.length === 0 ? (
        <PromptGridSkeleton />
      ) : filteredPosts.length > 0 ? (
        <>
          <div className="flex items-start gap-3 sm:gap-4 w-full" id="vertical-masonry-feed">
            {masonryColumns.map((colItems, colIdx) => (
              <div key={colIdx} className="flex-1 min-w-0 flex flex-col gap-3 sm:gap-4">
                {colItems.map(({ post, globalIndex }) => (
                  <div key={post.id} className="w-full">
                    <PromptCard
                      post={post}
                      priority={globalIndex < 8}
                      onAspectRatioResolved={handleAspectRatioResolved}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Bottom Sentinel for Infinite Scroll */}
          <div ref={bottomSentinelRef} className="w-full h-10" />

          {/* Loading Indicator or Finished Message (only show end once full catalog is truly loaded) */}
          {hasMore ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2.5">
              {catalogLoadError && !hasMoreLoaded ? (
                <button
                  type="button"
                  onClick={() => void ensureFullCatalogLoaded()}
                  className="text-xs font-bold text-[#E60023] hover:underline cursor-pointer bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 px-4 py-2 rounded-full border border-red-200 dark:border-red-900/40 transition-colors"
                >
                  Slow connection detected — Tap to load more prompts
                </button>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-2 text-xs text-neutral-500 font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin text-[#E60023]" />
                    <span>
                      {isCatalogLoading && !hasMoreLoaded
                        ? 'Loading full prompt collection...'
                        : 'Loading more prompts...'}
                    </span>
                  </div>
                  {hasMoreLoaded && (
                    <button
                      type="button"
                      onClick={() => {
                        void ensureFullCatalogLoaded();
                        setDisplayedCount((prev) => Math.min(prev + SCROLL_BATCH_SIZE, filteredPosts.length));
                      }}
                      className="text-xs font-bold text-[#E60023] hover:underline cursor-pointer bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 px-3.5 py-1.5 rounded-full border border-red-200 dark:border-red-900/40 transition-colors"
                    >
                      Load more prompts ({filteredPosts.length - displayedCount} remaining)
                    </button>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="text-center py-12 px-4 mt-6 border-t border-neutral-200/70 dark:border-neutral-800/70 max-w-md mx-auto">
              <p className="text-sm text-neutral-500 dark:text-neutral-400 font-medium">
                You&apos;ve reached the end of our prompt collection. Come back later for more posts.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16 px-4 bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 max-w-lg mx-auto shadow-sm">
          {!isFullCatalogLoaded && totalPublishedCount === 0 ? (
            <div className="flex items-center justify-center gap-2 text-xs text-neutral-500 font-semibold py-8">
              <Loader2 className="w-4 h-4 animate-spin text-[#E60023]" />
              <span>Loading prompt collection...</span>
            </div>
          ) : totalPublishedCount === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400 font-medium">
              You&apos;ve reached the end of our prompt collection. Come back later for more posts.
            </p>
          ) : searchQuery.trim() && !isAiSearchEnabled ? (
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-2">
                <Sparkles className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-amber-700 dark:text-amber-300">
                no results for this term try using AI search
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const isLoggedIn = Boolean(userAccount && userAccount.isLoggedIn);
                    if (!isLoggedIn) {
                      showToast('Please log in to your account to use AI Search!');
                      openAuthModal('Please sign in or create a free account to use AI Search.');
                      return;
                    }
                    const isPaid = isProUser || ['starter', 'pro', 'vip'].includes(planTier) || Boolean(userAccount?.isProUser);
                    if (!isPaid) {
                      showToast('AI Search is an exclusive Pro feature. Upgrade to a paid plan to get 3 daily AI searches!');
                      setIsProCheckoutModalOpen(true);
                      return;
                    }
                    if (aiSearchRemaining <= 0) {
                      showToast('You have used your 3 daily AI searches for today. It will reset tomorrow!');
                      return;
                    }
                    setIsAiSearchEnabled(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#E60023] hover:bg-[#ad081b] text-white text-xs font-bold shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Try AI Search</span>
                </button>
                <button
                  onClick={() => setSearchQuery('')}
                  className="px-5 py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-bold transition-all"
                >
                  Clear Search
                </button>
              </div>
            </div>
          ) : searchQuery.trim() && aiSearchRemaining <= 0 ? (
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-2">
                <Sparkles className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-amber-700 dark:text-amber-300">
                You have used your 3 daily AI searches. Your quota will reset tomorrow!
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setSearchQuery('')}
                  className="px-5 py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-bold transition-all"
                >
                  Clear Search
                </button>
              </div>
            </div>
          ) : selectedCategory === 'video-prompts' && !searchQuery.trim() ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/60 text-[#E60023] flex items-center justify-center mx-auto mb-4">
                <Video className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-2">
                No Video Prompts Yet
              </h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
                Video prompts added from the Admin Panel will appear here automatically.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedTool('all');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
              >
                <Filter className="w-4 h-4" />
                <span>Browse All Prompts</span>
              </button>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
                <SearchX className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-2">
                No Prompts Found
              </h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
                We couldn&apos;t find any prompts matching your active search or category filters. Try resetting your filters to explore all prompts.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedTool('all');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md transition-colors"
              >
                <Filter className="w-4 h-4" />
                <span>Reset All Filters</span>
              </button>
            </>
          )}
        </div>
      )}
    </main>
  );
};
