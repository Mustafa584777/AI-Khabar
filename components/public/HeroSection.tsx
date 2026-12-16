'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import {
  Search,
  ChevronDown,
  Sparkles,
  TrendingUp,
  Flame,
  Copy,
  Clock,
  Check,
  Sliders,
  Shuffle,
  Heart,
} from 'lucide-react';
import { getPromptSlug, getDynamicPopularTags, getOptimizedImageUrl } from '@/lib/utils';
import { isPromptVisibleOnFrontend } from '@/lib/post-visibility';
import { pushPromptHistoryState } from '@/lib/navigation';
import { GeminiWatermarkRemoverBox } from './GeminiWatermarkRemoverBox';
import { PolaroidNavigationCards } from './PolaroidNavigationCards';

export const HeroSection = () => {
  const {
    searchQuery,
    setSearchQuery,
    settings,
    selectedCategory,
    setSelectedCategory,
    selectedSort,
    setSelectedSort,
    reshuffleDiscovery,
    tasteProfile,
    setIsTasteModalOpen,
    setIsSearchModalOpen,
    categories,
    posts,
    setSelectedPost,
    popularSearchQueries,
    recordSearchQuery,
    isAiSearchEnabled,
    setIsAiSearchEnabled,
    aiSearchRemaining,
    isProUser,
    planTier,
    setIsProCheckoutModalOpen,
    showToast,
    userAccount,
    openAuthModal,
    performAiSearch,
    ensureFullCatalogLoaded,
  } = useApp();

  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const popularTags = useMemo(() => {
    return settings.popularTags && settings.popularTags.length > 0
      ? settings.popularTags
      : ['Traditional saree', 'trending mirror selfie', 'BMW', 'Sukuna', 'Instagram Trend', 'Couple'];
  }, [settings.popularTags]);

  // Compute category previews strictly when search dropdown opens so initial hero mount stays 0ms
  const validMostViewedCategories = useMemo(() => {
    if (!isSearchOpen) return [];
    const published = posts.filter((p) => isPromptVisibleOnFrontend(p));
    return categories
      .map((cat) => {
        const catPosts = published.filter(
          (p) => p.category.toLowerCase() === cat.name.toLowerCase()
        );
        return {
          ...cat,
          postCount: catPosts.length,
          previewPosts: catPosts.slice(0, 4),
        };
      })
      .filter((cat) => cat.postCount >= 5);
  }, [isSearchOpen, categories, posts]);

  useEffect(() => {
    const handleTouchOrMouseDown = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleTouchOrMouseDown);
    document.addEventListener('touchstart', handleTouchOrMouseDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleTouchOrMouseDown);
      document.removeEventListener('touchstart', handleTouchOrMouseDown);
    };
  }, []);

  const sortOptions = [
    {
      id: 'random' as const,
      label: 'Discover (Random)',
      icon: Shuffle,
      desc: 'Fresh randomized prompts to explore',
    },
    {
      id: 'trending' as const,
      label: 'Trending Now',
      icon: Flame,
      desc: 'Top trending & viral prompts',
    },
    {
      id: 'newest' as const,
      label: 'Latest First',
      icon: Clock,
      desc: 'Recently published prompts',
    },
    {
      id: 'oldest' as const,
      label: 'Oldest First',
      icon: Clock,
      desc: 'Oldest published prompts',
    },
    {
      id: 'most-copied' as const,
      label: 'Most Copied',
      icon: Copy,
      desc: 'Most copied prompts',
    },
    {
      id: 'most-popular' as const,
      label: 'Most Popular',
      icon: Sparkles,
      desc: 'Most viewed prompts',
    },
    {
      id: 'most-liked' as const,
      label: 'Most Liked',
      icon: Heart,
      desc: 'Most liked prompts',
    },
  ];

  const currentSortOption =
    sortOptions.find((opt) => opt.id === selectedSort) || sortOptions[0];
  const CurrentSortIcon = currentSortOption.icon;

  return (
    <section className="relative w-full max-w-4xl mx-auto pt-8 pb-4 px-4 sm:px-6 text-center">
      <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-neutral-900 dark:text-white mb-4">
        {settings.heroHeadline || 'Trending Copy Paste Photo Prompts'}
      </h1>

      <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto mb-6">
        {settings.heroSubheadline ||
          "Explore professionally crafted photo prompts for Gemini, and ChatGPT. Copy with 1 click. Decode any image's prompt, generate new version, create new prompt from idea or edit an existing one."}
      </p>

      {/* Polaroid Tilted Category Navigation Showcase */}
      <PolaroidNavigationCards />

      {/* Free Gemini Watermark Remover Box */}
      <GeminiWatermarkRemoverBox />

      {/* Action Bar: Search & Sort Dropdown */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search Bar */}
        <div
          className={`flex-1 relative group transition-all ${
            isSearchOpen ? 'z-40' : 'z-20'
          }`}
          ref={searchContainerRef}
        >
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-neutral-400 group-focus-within:text-[#E60023] transition-colors z-30">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              setIsSearchOpen(true);
              void ensureFullCatalogLoaded();
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
              void ensureFullCatalogLoaded();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const q = searchQuery.trim();
                if (q) {
                  recordSearchQuery(q);
                  setIsSearchOpen(false);
                  if (isAiSearchEnabled && userAccount?.isLoggedIn) {
                    const isPaid = isProUser || ['starter', 'pro', 'vip'].includes(planTier) || Boolean(userAccount?.isProUser);
                    if (!isPaid) {
                      showToast('AI Search is an exclusive Pro feature. Upgrade to a paid plan to get 3 daily AI searches!');
                      setIsProCheckoutModalOpen(true);
                    } else if (aiSearchRemaining <= 0) {
                      showToast('You have used your 3 daily AI searches for today. It will reset tomorrow!');
                    } else {
                      void performAiSearch(q, true);
                    }
                  }
                }
              }
            }}
            placeholder="Search prompts for aesthetics, cameras, or subjects..."
            className="w-full relative z-20 pl-12 pr-44 sm:pr-48 py-3.5 bg-[#efefef] dark:bg-neutral-800 border-0 rounded-full text-sm font-medium text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E60023]/40 placeholder:text-neutral-500 transition-all shadow-sm"
            id="hero-search-input"
          />
          
          {/* Red Clear Text Button before AI Search button with increased right margin */}
          {searchQuery && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSearchQuery('');
              }}
              className="absolute right-32 sm:right-36 top-1/2 -translate-y-1/2 text-xs font-bold text-[#E60023] hover:underline bg-transparent border-none p-1 cursor-pointer transition-colors z-30"
              title="Clear text"
            >
              Clear
            </button>
          )}

          {/* AI Search Toggle Button Inside Hero Search Box */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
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
              if (!isAiSearchEnabled && aiSearchRemaining <= 0) {
                showToast('You have used your 3 daily AI searches for today. It will reset tomorrow!');
                return;
              }
              setIsAiSearchEnabled(!isAiSearchEnabled);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 transition-all z-30 bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-300 dark:hover:bg-neutral-600 shadow-xs cursor-pointer"
            title={
              !userAccount?.isLoggedIn
                ? 'Log in to enable AI Search'
                : isAiSearchEnabled && (isProUser || aiSearchRemaining > 0)
                ? 'AI Search Enabled (Click to disable)'
                : 'AI Search Disabled (Click to enable)'
            }
          >
            <div
              className={`w-5 h-3 rounded-full transition-colors flex items-center px-0.5 ${
                isAiSearchEnabled && userAccount?.isLoggedIn && (isProUser || aiSearchRemaining > 0)
                  ? 'bg-[#E60023] justify-end'
                  : 'bg-neutral-400 dark:bg-neutral-500 justify-start'
              }`}
            >
              <div className="w-2 h-2 rounded-full bg-white shadow-xs" />
            </div>
            <span>AI Search</span>
          </button>

          {/* Search Suggestions & Most Viewed Categories Overlay (Anchored directly below input, expands to bottom nav with scroll) */}
          {isSearchOpen && (
            <div
              className="absolute top-full inset-x-0 mt-2 bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 z-40 text-left overflow-y-auto max-h-[calc(100dvh-200px)] sm:max-h-[520px] space-y-6 animate-fade-in"
            >
              {/* Most Searched Queries (Real User Search Queries) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-neutral-400 uppercase tracking-wider">
                    <Flame className="w-3.5 h-3.5 text-[#E60023]" />
                    <span>Most Searched Queries (Real-Time)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      setIsSearchModalOpen(true);
                    }}
                    className="text-[11px] font-bold text-[#E60023] hover:underline"
                  >
                    Open Full Search
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(popularSearchQueries.length > 0
                    ? popularSearchQueries
                    : [
                        'Cyberpunk neon portrait',
                        'Cinematic golden hour',
                        'Minimalist aesthetic logo',
                        'Vintage 35mm film',
                        'Anime masterpiece',
                        'Hyperrealistic 8K model',
                      ]
                  ).map((query) => (
                    <button
                      key={query}
                      type="button"
                      onClick={() => {
                        recordSearchQuery(query);
                        setSearchQuery(query);
                        setIsSearchOpen(false);
                        if (isAiSearchEnabled && userAccount?.isLoggedIn) {
                          if (!isProUser && aiSearchRemaining <= 0) {
                            showToast('You have used all of your AI search quota, please upgrade plan to unlock more limit');
                            setIsProCheckoutModalOpen(true);
                          } else {
                            void performAiSearch(query, true);
                          }
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E60023] hover:text-white text-neutral-700 dark:text-neutral-300 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs hover:shadow-xs"
                    >
                      <Search className="w-3 h-3 opacity-60" />
                      <span>{query}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Most Viewed Categories with Image Previews (Excluding categories with < 5 prompts) */}
              {validMostViewedCategories.length > 0 && (
                <div className="space-y-5 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <span className="text-xs font-black text-neutral-400 uppercase tracking-wider block">
                    Most Viewed Categories
                  </span>
                  
                  {validMostViewedCategories.map((cat) => {
                    const catPosts = cat.previewPosts;

                    return (
                      <div key={cat.id} className="space-y-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.name);
                            setSearchQuery('');
                            setIsSearchOpen(false);
                          }}
                          className="flex items-center gap-1 text-sm font-black text-neutral-900 dark:text-white hover:text-[#E60023] transition-colors group"
                        >
                          <span>{cat.name}</span>
                          <ChevronDown className="w-4 h-4 -rotate-90 group-hover:translate-x-1 transition-transform" />
                        </button>

                        {/* 4 Image Thumbnails Row */}
                        <div className="grid grid-cols-4 gap-2 sm:gap-3">
                          {catPosts.length > 0 ? (
                            catPosts.map((post) => (
                              <div
                                key={post.id}
                                onClick={() => {
                                  setSelectedPost(post);
                                  pushPromptHistoryState(post.id, getPromptSlug(post));
                                  setIsSearchOpen(false);
                                }}
                                className="relative aspect-square rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 cursor-pointer group shadow-xs hover:shadow-md transition-all"
                              >
                                <Image
                                  src={getOptimizedImageUrl(post.imageUrl, 200)}
                                  alt={post.title}
                                  fill
                                  unoptimized
                                  sizes="80px"
                                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                                  <span className="text-[10px] font-bold text-white truncate">
                                    {post.title}
                                  </span>
                                </div>
                              </div>
                            ))
                          ) : (
                            [1, 2, 3, 4].map((i) => (
                              <div
                                key={i}
                                className="aspect-square rounded-2xl bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center text-[10px] text-neutral-400 font-bold"
                              >
                                Preview
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Dynamic Sort Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsSortOpen(!isSortOpen)}
            className="w-full sm:w-auto flex items-center justify-between gap-2.5 px-5 py-3.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-full text-sm font-bold shadow-md hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-all cursor-pointer"
            id="sort-filter-dropdown-btn"
          >
            <div className="flex items-center gap-2">
              <CurrentSortIcon className="w-4 h-4 text-amber-400 dark:text-amber-600" />
              <span>{currentSortOption.label}</span>
            </div>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ${
                isSortOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Dropdown Menu */}
          {isSortOpen && (
            <div className="absolute top-full right-0 mt-2 w-full sm:w-64 bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 py-2 z-50 animate-scale-in">
              <ul className="text-left divide-y divide-neutral-100 dark:divide-neutral-800/60">
                {/* Sort Options */}
                <li className="p-1">
                  <span className="px-3 py-1.5 text-[10px] uppercase tracking-widest font-bold text-neutral-400 dark:text-neutral-500 block">
                    Sort & Discovery
                  </span>
                  <div className="space-y-0.5 mt-1">
                    {sortOptions.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected = selectedSort === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            if (opt.id === 'random') {
                              reshuffleDiscovery();
                            }
                            setSelectedSort(opt.id);
                            if (opt.id === 'newest') {
                              setSelectedCategory('latest');
                            } else if (selectedCategory === 'latest') {
                              setSelectedCategory('');
                            }
                            setIsSortOpen(false);
                            setTimeout(() => {
                              const el =
                                document.getElementById('categories-filter-bar') ||
                                document.getElementById('prompts-grid-section');
                              if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }
                            }, 80);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-neutral-100 dark:bg-neutral-800 text-[#E60023] font-bold'
                              : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Icon
                              className={`w-3.5 h-3.5 ${
                                isSelected
                                  ? 'text-[#E60023]'
                                  : 'text-neutral-500 dark:text-neutral-400'
                              }`}
                            />
                            <span>{opt.label}</span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#E60023]" />}
                        </button>
                      );
                    })}
                  </div>
                </li>

                {/* Quick Explorer Popular Tags */}
                {popularTags.length > 0 && (
                  <li className="p-1 pt-2">
                    <span className="px-3 py-1.5 text-[10px] uppercase tracking-widest font-bold text-neutral-400 dark:text-neutral-500 block">
                      Popular Themes
                    </span>
                    <div className="space-y-0.5 mt-1">
                      {popularTags.slice(0, 6).map((tag) => (
                        <button
                          key={tag}
                          onClick={() => {
                            setSearchQuery(tag);
                            setSelectedCategory('all');
                            setIsSortOpen(false);
                            setTimeout(() => {
                              const el =
                                document.getElementById('categories-filter-bar') ||
                                document.getElementById('prompts-grid-section');
                              if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }
                            }, 80);
                          }}
                          className="w-full text-left px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 rounded-xl transition-colors truncate cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Quick Chips Container */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 mt-8">
        <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-widest mr-1">
          Popular:
        </span>
        {popularTags.map((tag) => (
          <button
            key={tag}
            onClick={() => {
              setSearchQuery(tag);
              setSelectedCategory('all');
              if (isAiSearchEnabled && userAccount?.isLoggedIn) {
                if (!isProUser && aiSearchRemaining <= 0) {
                  showToast('You have used all of your AI search quota, please upgrade plan to unlock more limit');
                  setIsProCheckoutModalOpen(true);
                } else {
                  void performAiSearch(tag, true);
                }
              }
            }}
            className={`px-4 py-1.5 rounded-full border text-[11px] font-bold transition-all shadow-xs ${
              searchQuery.toLowerCase() === tag.toLowerCase()
                ? 'bg-[#E60023] border-[#E60023] text-white'
                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-[#E60023] hover:text-[#E60023]'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>
    </section>
  );
};
