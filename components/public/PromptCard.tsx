'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { PromptPost } from '@/types/prompt';
import { useApp } from '@/context/AppContext';
import Image from 'next/image';
import { Sparkles, Bookmark, Crown, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Layers, Copy, Video, Play, X } from 'lucide-react';
import { getPromptSlug, getOptimizedImageUrl, getImageFallbackCandidates, getOptimizedVideoUrl, getVideoFallbackCandidates, detectPostAspectRatio, getPromptMetaDescription } from '@/lib/utils';
import { isVideoPrompt } from '@/lib/post-visibility';
import { startRouteNavigation, pushPromptHistoryState } from '@/lib/navigation';
import {
  warmPromptDetailModalChunk,
  preloadAndCacheImageUrl,
  recordLoadedImageElement,
  getCachedImageAspectRatio,
} from '@/lib/viewport-cache';

export const PromptCard = ({
  post,
  priority = false,
  onAspectRatioResolved,
}: {
  post: PromptPost;
  priority?: boolean;
  onAspectRatioResolved?: (postId: string, heightOverWidth: number) => void;
}) => {
  const {
    setSelectedPost,
    toggleBookmark,
    bookmarkedIds,
    showToast,
    isPromptUnlocked,
    isProUser,
    userAccount,
    openAuthModal,
    copyPromptToClipboard,
    selectedCategory,
  } = useApp();

  const router = useRouter();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [fallbackAttempts, setFallbackAttempts] = useState<Record<string, number>>({});
  const [videoFallbackAttempt, setVideoFallbackAttempt] = useState<number>(-1);
  const isVideo = isVideoPrompt(post) && Boolean(post.videoUrl);
  const isVideoSectionActive = selectedCategory === 'video-prompts';
  const [isInlineVideoPlaying, setIsInlineVideoPlaying] = useState(false);
  const [prevVideoResetKey, setPrevVideoResetKey] = useState(() => `${post.id}::${selectedCategory}`);
  const currentVideoResetKey = `${post.id}::${selectedCategory}`;
  if (currentVideoResetKey !== prevVideoResetKey) {
    setPrevVideoResetKey(currentVideoResetKey);
    if (isInlineVideoPlaying) {
      setIsInlineVideoPlaying(false);
    }
    if (videoFallbackAttempt !== -1) {
      setVideoFallbackAttempt(-1);
    }
  }
  const [resolvedAspectRatio, setResolvedAspectRatio] = useState<string | null>(() =>
    post.imageUrl ? getCachedImageAspectRatio(post.imageUrl) : null
  );
  const [inView, setInView] = useState(() => priority || typeof window === 'undefined' || !('IntersectionObserver' in window));
  const cardRef = useRef<HTMLElement>(null);
  const primaryImgRef = useRef<HTMLImageElement | null>(null);

  // All images for this card (Main image + additionalImages)
  const allImages = React.useMemo(() => {
    const list: string[] = [];
    if (post.imageUrl && typeof post.imageUrl === 'string') {
      list.push(post.imageUrl.trim());
    }
    if (Array.isArray(post.additionalImages)) {
      post.additionalImages.forEach((img) => {
        if (img && typeof img === 'string' && img.trim() && !list.includes(img.trim())) {
          list.push(img.trim());
        }
      });
    }
    return list;
  }, [post.imageUrl, post.additionalImages]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const isMultiple = allImages.length > 1;

  // Selected prompt cards (~40%) slide vertically top-to-bottom, rest slide horizontally
  const isVerticalSlide = React.useMemo(() => {
    if (!post.id) return false;
    let hash = 0;
    for (let i = 0; i < post.id.length; i++) {
      hash = (hash << 5) - hash + post.id.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) % 5 < 2; // 40% vertical top-to-bottom
  }, [post.id]);

  // In vertical top-to-bottom mode, render reverse order in DOM so that +100% translation steps slide from top to bottom
  const displayImages = React.useMemo(() => {
    if (isVerticalSlide) {
      return [...allImages].reverse();
    }
    return allImages;
  }, [allImages, isVerticalSlide]);

  const translateYPercent = React.useMemo(() => {
    if (!isVerticalSlide || allImages.length === 0) return 0;
    return -((allImages.length - 1 - activeImageIndex) * 100);
  }, [isVerticalSlide, allImages.length, activeImageIndex]);

  // Individual natural duration: 2.6s, 2.7s, 2.8s, 3.0s (2600ms, 2700ms, 2800ms, 3000ms)
  const slideInterval = React.useMemo(() => {
    const durations = [2600, 2700, 2800, 3000];
    if (!post.id) {
      return durations[Math.floor(Math.random() * durations.length)];
    }
    let hash = 0;
    for (let i = 0; i < post.id.length; i++) {
      hash = (hash << 5) - hash + post.id.charCodeAt(i);
      hash |= 0;
    }
    return durations[Math.abs(hash) % durations.length];
  }, [post.id]);

  // Auto-slide images infinitely when multiple images exist with natural asynchronous stagger
  useEffect(() => {
    if (!isMultiple || !inView) return;

    // Stagger start time slightly past initial paint so boot TBT remains 0ms
    const charCode = post.id ? post.id.charCodeAt(post.id.length - 1) : 0;
    const initialOffset = 2200 + (charCode % 8) * 250;

    let intervalId: NodeJS.Timeout | null = null;
    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        setActiveImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
      }, slideInterval);
    }, initialOffset);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [isMultiple, inView, allImages.length, slideInterval, post.id]);

  const isBookmarked = bookmarkedIds.includes(post.id);
  const isUnlocked = isPromptUnlocked(post.id, post.isPremium);
  const promptSlug = getPromptSlug(post);
  const detectedRatio = detectPostAspectRatio(post);
  const effectiveAspectRatio =
    resolvedAspectRatio || (post.imageUrl ? getCachedImageAspectRatio(post.imageUrl) : null) || detectedRatio;
  const currentImg = isMultiple ? (allImages[activeImageIndex] || post.imageUrl) : post.imageUrl;
  const optimizedImgUrl = getOptimizedImageUrl(currentImg, 600);
  const optimizedVideoUrl = isVideo ? getOptimizedVideoUrl(post.videoUrl) : '';
  const videoCandidates = React.useMemo(
    () => (isVideo ? getVideoFallbackCandidates(optimizedVideoUrl, promptSlug) : []),
    [isVideo, optimizedVideoUrl, promptSlug]
  );
  const activeVideoSrc =
    videoFallbackAttempt >= 0 && videoFallbackAttempt < videoCandidates.length
      ? videoCandidates[videoFallbackAttempt]
      : optimizedVideoUrl;

  const syncNaturalRatio = React.useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !img.naturalWidth || !img.naturalHeight) return;
      setImageLoaded(true);
      recordLoadedImageElement(post.imageUrl, 360, img);
      const ratioStr = `${img.naturalWidth} / ${img.naturalHeight}`;
      setResolvedAspectRatio((prev) => (prev === ratioStr ? prev : ratioStr));
      onAspectRatioResolved?.(post.id, img.naturalHeight / img.naturalWidth);
    },
    [post.id, post.imageUrl, onAspectRatioResolved]
  );

  // Resolve cached images that already finished loading before hydration
  useEffect(() => {
    if (!inView) return;
    const img = primaryImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      syncNaturalRatio(img);
    }
  }, [inView, post.imageUrl, syncNaturalRatio]);

  // Viewport IntersectionObserver: strictly loads images only when entering or near viewport
  useEffect(() => {
    if (inView) return;
    const el = cardRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '150px 0px', threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  const handleCardClick = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.button === 1) return;
    e.preventDefault();
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('auraprompt_active_slider_images');
        sessionStorage.removeItem('auraprompt_active_slider_index');
      } catch {}
    }
    setSelectedPost(post);
    pushPromptHistoryState(post.id, promptSlug);
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    let isLoggedIn = userAccount?.isLoggedIn;
    if (!isLoggedIn && typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('promptcms_user_account');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.isLoggedIn) isLoggedIn = true;
        }
      } catch (err) {}
    }
    if (!isLoggedIn) {
      openAuthModal('Please sign in or create an account to save prompts to your collection.');
      return;
    }
    toggleBookmark(post.id);
  };

  const handleDeconstructImagePrompt = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window !== 'undefined') {
      if (post.imageUrl) {
        sessionStorage.setItem('promptcms_studio_image_preload', post.imageUrl);
        sessionStorage.setItem('auraprompt_studio_image_preload', post.imageUrl);
      }
      sessionStorage.setItem('promptcms_studio_tab', 'reverse');
    }
    startRouteNavigation('/create', 'Opening Image-to-Prompt Studio...');
    router.push('/create');
    showToast('Loaded prompt image into Image-to-Prompt tool!');
  };

  return (
    <article
      ref={cardRef}
      itemScope
      itemType="https://schema.org/CreativeWork"
      className="group relative rounded-[20px] sm:rounded-[24px] overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800/80 cursor-pointer shadow-xs hover:shadow-xl select-none w-full"
      id={`prompt-pin-${post.id}`}
      style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
      onMouseEnter={() => {
        setIsHovered(true);
        warmPromptDetailModalChunk();
        if (post.imageUrl) preloadAndCacheImageUrl(post.imageUrl, 800);
      }}
      onTouchStart={() => {
        warmPromptDetailModalChunk();
        if (post.imageUrl) preloadAndCacheImageUrl(post.imageUrl, 800);
      }}
      onMouseLeave={() => setIsHovered(false)}
    >
      <h2 className="sr-only" itemProp="name">{post.title}</h2>
      <p className="sr-only" itemProp="description">{getPromptMetaDescription(post)}</p>
      <a
        href={`/${promptSlug}`}
        onClick={handleCardClick}
        style={{ aspectRatio: effectiveAspectRatio }}
        aria-label={`${post.title} - ${post.category} AI ${isVideo ? 'Video' : 'Photo'} Prompt`}
        className="block relative w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800 focus:outline-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="sr-only">{post.title} - {post.category} copy paste prompt</span>
        {/* Premium Badge */}
        {post.isPremium && (
          <div className={`absolute top-2.5 left-2.5 z-20 flex items-center justify-center w-7 h-7 rounded-full shadow-lg pointer-events-none ${
            isUnlocked && !isProUser
              ? 'bg-emerald-950/90 border border-emerald-400/60 text-emerald-300'
              : 'bg-black/85 border border-amber-400/60 text-amber-300'
          }`}>
            <Crown className={`w-3.5 h-3.5 ${isUnlocked && !isProUser ? 'fill-emerald-400 text-emerald-400' : 'fill-amber-400 text-amber-400'}`} />
          </div>
        )}

        {/* Video Badge / Stop Inline Playback Control */}
        {isVideo && (
          isVideoSectionActive && isInlineVideoPlaying ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsInlineVideoPlaying(false);
              }}
              className="absolute top-2.5 right-2.5 z-30 w-7 h-7 rounded-full bg-black/80 hover:bg-[#E60023] text-white flex items-center justify-center shadow-lg border border-white/20 cursor-pointer"
              title="Stop video"
              aria-label="Stop video"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 px-2 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[10px] font-bold shadow-lg border border-white/15 pointer-events-none">
              <Video className="w-3 h-3 text-[#E60023]" />
              <span>Video</span>
            </div>
          )
        )}

        {/* Click-to-play Video inside Video Prompts section (never loads video until user clicks Play) */}
        {inView && isVideo && isVideoSectionActive && isInlineVideoPlaying ? (
          <video
            key={activeVideoSrc}
            src={activeVideoSrc}
            poster={post.imageUrl ? getOptimizedImageUrl(post.imageUrl, 520) : undefined}
            controls
            autoPlay
            playsInline
            loop
            preload="auto"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="absolute inset-0 w-full h-full object-cover bg-black z-20"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth > 0 && v.videoHeight > 0) {
                const ratioStr = `${v.videoWidth} / ${v.videoHeight}`;
                setResolvedAspectRatio((prev) => (prev === ratioStr ? prev : ratioStr));
                onAspectRatioResolved?.(post.id, v.videoHeight / v.videoWidth);
              }
            }}
            onError={() => {
              const nextAttempt = videoFallbackAttempt + 1;
              if (nextAttempt < videoCandidates.length) {
                setVideoFallbackAttempt(nextAttempt);
              }
            }}
          />
        ) : inView && !isVideo && isMultiple ? (
          <div
            className={`absolute inset-0 flex ${
              isVerticalSlide ? 'flex-col' : 'flex-row'
            } transition-transform duration-700 ease-in-out will-change-transform`}
            style={{
              transform: isVerticalSlide
                ? `translateY(${translateYPercent}%)`
                : `translateX(-${activeImageIndex * 100}%)`,
            }}
          >
            {displayImages.map((imgUrl, idx) => {
              const img360 = getOptimizedImageUrl(imgUrl, 360);
              const img280 = getOptimizedImageUrl(imgUrl, 280);
              const img520 = getOptimizedImageUrl(imgUrl, 520);
              const candidates = getImageFallbackCandidates(img360, promptSlug);
              const attempt = fallbackAttempts[imgUrl] ?? -1;
              const activeSrc = attempt >= 0 && attempt < candidates.length ? candidates[attempt] : img360;
              const isUsingFallback = attempt >= 0;
              const hasOptimized = !isUsingFallback && img360 !== imgUrl;
              const isLeadImage = imgUrl === allImages[0];
              return (
                <div key={`${imgUrl}-${idx}`} className="w-full h-full shrink-0 relative overflow-hidden bg-neutral-900">
                  <img
                    ref={isLeadImage ? primaryImgRef : undefined}
                    src={activeSrc}
                    srcSet={hasOptimized ? `${img280} 280w, ${img360} 360w, ${img520} 520w` : undefined}
                    sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 240px"
                    alt={`${post.imageAlt || post.title} - photo ${idx + 1}`}
                    draggable={false}
                    className="w-full h-full object-cover object-top select-none pointer-events-none"
                    referrerPolicy="no-referrer"
                    loading={priority && isLeadImage ? 'eager' : 'lazy'}
                    fetchPriority={priority && isLeadImage ? 'high' : 'auto'}
                    decoding="async"
                    onLoad={isLeadImage ? (e) => syncNaturalRatio(e.currentTarget) : undefined}
                    onError={() => {
                      const nextAttempt = attempt + 1;
                      if (nextAttempt < candidates.length) {
                        setFallbackAttempts((prev) => ({ ...prev, [imgUrl]: nextAttempt }));
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        ) : inView && post.imageUrl ? (
          (() => {
            const img360 = getOptimizedImageUrl(post.imageUrl, 360);
            const img280 = getOptimizedImageUrl(post.imageUrl, 280);
            const img520 = getOptimizedImageUrl(post.imageUrl, 520);
            const candidates = getImageFallbackCandidates(img360, promptSlug);
            const attempt = fallbackAttempts[post.imageUrl] ?? -1;
            const activeSrc = attempt >= 0 && attempt < candidates.length ? candidates[attempt] : img360;
            const hasOptimized = attempt < 0 && img360 !== post.imageUrl;
            const allFailed = attempt >= candidates.length && !imageLoaded;
            if (allFailed) {
              return (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-neutral-800 to-neutral-900 text-neutral-400">
                  <Sparkles className="w-8 h-8 opacity-40" />
                </div>
              );
            }
            return (
              <img
                key={activeSrc}
                ref={primaryImgRef}
                src={activeSrc}
                srcSet={hasOptimized ? `${img280} 280w, ${img360} 360w, ${img520} 520w` : undefined}
                sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 240px"
                alt={post.imageAlt || post.title}
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
                referrerPolicy="no-referrer"
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : 'auto'}
                decoding="async"
                onLoad={(e) => syncNaturalRatio(e.currentTarget)}
                onError={() => {
                  const nextAttempt = attempt + 1;
                  setFallbackAttempts((prev) => ({ ...prev, [post.imageUrl]: nextAttempt }));
                }}
              />
            );
          })()
        ) : !post.imageUrl ? (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-neutral-900 via-neutral-800 to-neutral-900 text-neutral-400">
            {isVideo ? <Video className="w-8 h-8 opacity-35" /> : <Sparkles className="w-8 h-8 opacity-40" />}
          </div>
        ) : null}

        {/* Centered Play Button for Video Cards (interactive only inside Video Prompts section; indicator-only outside) */}
        {isVideo && !(isVideoSectionActive && isInlineVideoPlaying) && (
          isVideoSectionActive ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsInlineVideoPlaying(true);
              }}
              aria-label={`Play ${post.title}`}
              title="Play video"
              className="absolute inset-0 m-auto z-20 w-12 h-12 rounded-full bg-black/75 hover:bg-[#E60023] text-white backdrop-blur-md shadow-xl border border-white/25 flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </button>
          ) : (
            <div className="absolute inset-0 m-auto z-20 w-11 h-11 rounded-full bg-black/65 text-white backdrop-blur-md shadow-lg border border-white/20 flex items-center justify-center pointer-events-none">
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </div>
          )
        )}

        {/* Dark Semi-Transparent Overlay with White Action Buttons (only for unlocked/free cards so locked cards always open prompt view) */}
        {!(post.isPremium && !isUnlocked) && !(isVideoSectionActive && isInlineVideoPlaying) && (
          <div className={`hidden sm:flex absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto justify-center gap-2 z-10 px-3 ${isVideo ? 'items-end pb-3' : 'items-center'}`}>
            {userAccount?.isLoggedIn && (
              <button
                type="button"
                onClick={handleBookmark}
                className={`w-10 h-10 rounded-full bg-white hover:bg-neutral-100 text-neutral-900 shadow-2xl flex items-center justify-center ${
                  isBookmarked ? 'ring-2 ring-[#E60023] text-[#E60023]' : 'text-neutral-900'
                }`}
                title={isBookmarked ? 'Saved (Click to remove)' : 'Save prompt'}
                aria-label="Save prompt"
              >
                {isBookmarked ? (
                  <Bookmark className="w-4 h-4 fill-[#E60023] text-[#E60023]" />
                ) : (
                  <Bookmark className="w-4 h-4 text-neutral-800" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                copyPromptToClipboard(post.promptText, post.id);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-neutral-100 text-neutral-900 shadow-2xl text-xs font-bold"
              title="Copy prompt"
              aria-label="Copy prompt"
            >
              <Copy className="w-3.5 h-3.5 text-neutral-800" />
              <span>Copy</span>
            </button>

            {(!isVideo || Boolean(post.imageUrl)) && (
              <button
                type="button"
                onClick={handleDeconstructImagePrompt}
                data-action="decode-prompt"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-neutral-100 text-neutral-900 shadow-2xl text-xs font-bold"
                title="Decode"
                aria-label="Decode"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Decode</span>
              </button>
            )}
          </div>
        )}

        {/* Multi-Image Pinterest Slider Controls on Card */}
        {!isVideo && isMultiple && (
          <>
            {isVerticalSlide ? (
              <>
                {/* Up Chevron Arrow on card hover (Previous photo) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
                  }}
                  className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 dark:bg-black/90 hover:bg-white text-neutral-900 dark:text-white shadow-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95 cursor-pointer border border-neutral-200/50"
                  title="Previous photo"
                  aria-label="Previous photo"
                >
                  <ChevronUp className="w-4 h-4 -translate-y-0.5" />
                </button>

                {/* Down Chevron Arrow on card hover (Next photo) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
                  }}
                  className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 dark:bg-black/90 hover:bg-white text-neutral-900 dark:text-white shadow-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95 cursor-pointer border border-neutral-200/50"
                  title="Next photo"
                  aria-label="Next photo"
                >
                  <ChevronDown className="w-4 h-4 translate-y-0.5" />
                </button>

                {/* Vertical Dot Indicators on right edge */}
                <div className="absolute right-2.5 inset-y-0 flex flex-col items-center justify-center gap-1.5 z-20 pointer-events-none">
                  {allImages.map((_, idx) => (
                    <span
                      key={idx}
                      className={`transition-all duration-300 rounded-full ${
                        idx === activeImageIndex
                          ? 'h-3.5 w-1 bg-white shadow-md'
                          : 'w-1 h-1 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            ) : (
              <>
                {/* Left Chevron Arrow on card hover */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 dark:bg-black/90 hover:bg-white text-neutral-900 dark:text-white shadow-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95 cursor-pointer border border-neutral-200/50"
                  title="Previous photo"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-4 h-4 -translate-x-0.5" />
                </button>

                {/* Right Chevron Arrow on card hover */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 dark:bg-black/90 hover:bg-white text-neutral-900 dark:text-white shadow-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95 cursor-pointer border border-neutral-200/50"
                  title="Next photo"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-4 h-4 translate-x-0.5" />
                </button>

                {/* Pinterest Dot Indicators at bottom */}
                <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-20 pointer-events-none">
                  {allImages.map((_, idx) => (
                    <span
                      key={idx}
                      className={`transition-all duration-300 rounded-full ${
                        idx === activeImageIndex
                          ? 'w-4 h-1.5 bg-white shadow-md'
                          : 'w-1.5 h-1.5 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}

      </a>
    </article>
  );
};
