'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { PromptPost } from '@/types/prompt';
import { useApp } from '@/context/AppContext';
import Image from 'next/image';
import { Sparkles, Bookmark, Crown, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Layers, Copy, Video } from 'lucide-react';
import { getPromptSlug, getOptimizedImageUrl, getImageFallbackCandidates, getOptimizedVideoUrl, getVideoFallbackCandidates, detectPostAspectRatio, getPromptMetaDescription } from '@/lib/utils';
import { isVideoPrompt } from '@/lib/post-visibility';
import { isPackPost, isPaidPack } from '@/lib/pack-security';
import { navigateSafely, pushPromptHistoryState } from '@/lib/navigation';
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
    selectedPost,
    setSelectedPost,
    toggleBookmark,
    bookmarkedIds,
    showToast,
    isPromptUnlocked,
    isProUser,
    userAccount,
    openAuthModal,
    copyPromptToClipboard,
  } = useApp();

  const router = useRouter();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [fallbackAttempts, setFallbackAttempts] = useState<Record<string, number>>({});
  const [videoFallbackAttempt, setVideoFallbackAttempt] = useState<number>(-1);
  const isVideo = isVideoPrompt(post) && Boolean(post.videoUrl);
  const isPack = isPackPost(post);
  const isPackPaid = isPaidPack(post);
  const packCount = isPack ? post.packItems!.length : 0;
  const [videoHasEnteredViewport, setVideoHasEnteredViewport] = useState<boolean>(
    () => isVideo && typeof window !== 'undefined' && !('IntersectionObserver' in window)
  );
  const [isVideoVisible, setIsVideoVisible] = useState<boolean>(false);
  const [videoReady, setVideoReady] = useState<boolean>(false);
  const [prevVideoResetKey, setPrevVideoResetKey] = useState(() => `${post.id}::${post.videoUrl || ''}`);
  const currentVideoResetKey = `${post.id}::${post.videoUrl || ''}`;
  if (currentVideoResetKey !== prevVideoResetKey) {
    setPrevVideoResetKey(currentVideoResetKey);
    if (videoHasEnteredViewport) setVideoHasEnteredViewport(false);
    if (isVideoVisible) setIsVideoVisible(false);
    if (videoReady) setVideoReady(false);
    if (videoFallbackAttempt !== -1) setVideoFallbackAttempt(-1);
  }
  const [resolvedAspectRatio, setResolvedAspectRatio] = useState<string | null>(() =>
    post.imageUrl ? getCachedImageAspectRatio(post.imageUrl) : null
  );
  const [inView, setInView] = useState(() => priority || typeof window === 'undefined' || !('IntersectionObserver' in window));
  const cardRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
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

  // Strict Viewport-Only Video Observer:
  // Below-the-fold videos NEVER mount/load/play until scrolled into the visible viewport,
  // and immediately pause whenever scrolled out of view.
  useEffect(() => {
    if (!isVideo) return;
    const el = cardRef.current;
    if (!el || typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        if (visible) {
          setVideoHasEnteredViewport(true);
        }
        setIsVideoVisible(visible);
      },
      { rootMargin: '0px', threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isVideo, post.id, post.videoUrl]);

  // Synchronize muted autoplay / pause with viewport visibility, modal state, and tab visibility
  const isDetailModalOpen = Boolean(selectedPost);
  useEffect(() => {
    if (!isVideo || !videoHasEnteredViewport) return;

    const syncPlayback = () => {
      const video = videoRef.current;
      if (!video) return;
      const shouldPlay =
        isVideoVisible &&
        !isDetailModalOpen &&
        (typeof document === 'undefined' || document.visibilityState !== 'hidden');

      if (shouldPlay) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else {
        video.pause();
      }
    };

    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [isVideo, videoHasEnteredViewport, isVideoVisible, isDetailModalOpen, activeVideoSrc]);

  // Report stable Chrome-group collage ratio for Prompt Pack cards so masonry packs them cleanly
  useEffect(() => {
    if (!isPack) return;
    onAspectRatioResolved?.(post.id, 1.42);
  }, [isPack, post.id, onAspectRatioResolved]);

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
    navigateSafely(router, '/create', 'Opening Image-to-Prompt Studio...');
    showToast('Loaded prompt image into Image-to-Prompt tool!');
  };

  if (isPack) {
    const packItems = post.packItems || [];
    const remainingCount = Math.max(0, packItems.length - 3);
    const tileSlots = [0, 1, 2];

    const renderPackTileImage = (itemIdx: number, isBlurredOverlay = false) => {
      const item = packItems[itemIdx];
      const rawUrl = item?.imageUrl || (itemIdx === 0 ? post.imageUrl : '');
      if (!rawUrl) {
        return (
          <div className="w-full h-full flex items-center justify-center bg-transparent text-neutral-400 dark:text-neutral-500">
            <Layers className="w-5 h-5 opacity-70" />
          </div>
        );
      }
      const img360 = getOptimizedImageUrl(rawUrl, 360);
      const candidates = getImageFallbackCandidates(img360, promptSlug);
      const attempt = fallbackAttempts[`pack-${itemIdx}-${rawUrl}`] ?? -1;
      const activeSrc = attempt >= 0 && attempt < candidates.length ? candidates[attempt] : img360;
      const allFailed = attempt >= candidates.length;
      if (allFailed) {
        return (
          <div className="w-full h-full flex items-center justify-center bg-transparent text-neutral-400 dark:text-neutral-500">
            <Sparkles className="w-5 h-5 opacity-55" />
          </div>
        );
      }
      return (
        <img
          src={activeSrc}
          alt={item?.imageAlt || item?.title || `${post.title} preview ${itemIdx + 1}`}
          draggable={false}
          className={`w-full h-full object-cover object-top select-none pointer-events-none transition-transform duration-300 ${
            isBlurredOverlay
              ? 'scale-[1.03]'
              : 'group-hover:scale-[1.03]'
          }`}
          referrerPolicy="no-referrer"
          loading={priority && itemIdx < 2 ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => {
            const nextAttempt = attempt + 1;
            setFallbackAttempts((prev) => ({ ...prev, [`pack-${itemIdx}-${rawUrl}`]: nextAttempt }));
          }}
        />
      );
    };

    return (
      <article
        ref={cardRef}
        itemScope
        itemType="https://schema.org/CreativeWork"
        className="group relative rounded-[22px] sm:rounded-[26px] overflow-hidden bg-transparent cursor-pointer shadow-[0_10px_30px_-10px_rgba(0,0,0,0.16),0_4px_12px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),0_4px_14px_-4px_rgba(0,0,0,0.35)] hover:shadow-[0_22px_45px_-12px_rgba(0,0,0,0.24),0_10px_20px_-8px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_24px_48px_-10px_rgba(0,0,0,0.72)] hover:-translate-y-1.5 hover:scale-[1.018] active:scale-[0.985] transition-all duration-300 ease-out will-change-transform select-none w-full"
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
          aria-label={`${post.title} - ${post.category} Prompt Pack (${packCount} Prompts)`}
          className="flex flex-col gap-2 p-2.5 sm:p-3 w-full focus:outline-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          <span className="sr-only">{post.title} - {post.category} prompt pack with {packCount} prompts</span>

          {/* Chrome Tab Group 2×2 Collage Grid */}
          <div className="grid grid-cols-2 grid-rows-2 gap-2 aspect-[4/5] w-full">
            {tileSlots.map((idx) => (
              <div
                key={`pack-tile-${idx}`}
                className="relative w-full h-full rounded-[14px] sm:rounded-[16px] overflow-hidden bg-transparent shadow-[0_6px_16px_-6px_rgba(0,0,0,0.16)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]"
              >
                {inView ? renderPackTileImage(idx, false) : null}
              </div>
            ))}

            {/* 4th (Bottom-Right) Tile with remaining count overlay */}
            <div className="relative isolate w-full h-full rounded-[14px] sm:rounded-[16px] overflow-hidden bg-transparent shadow-[0_6px_16px_-6px_rgba(0,0,0,0.16)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]">
              {packItems.length >= 4 ? (
                <>
                  {inView ? renderPackTileImage(3, true) : null}
                  <div className="absolute inset-0 rounded-[inherit] overflow-hidden bg-white/35 dark:bg-neutral-950/35 backdrop-blur-[2px] flex items-center justify-center">
                    <span className="text-2xl sm:text-[28px] font-extrabold text-neutral-900 dark:text-white tabular-nums tracking-tight leading-none drop-shadow-[0_1px_6px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                      +{remainingCount}
                    </span>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 bg-transparent text-neutral-900 dark:text-white">
                  <Layers className="w-4 h-4 opacity-75" />
                  <span className="text-xs font-extrabold tabular-nums">{packCount}</span>
                </div>
              )}
            </div>
          </div>

          {/* Crisp Single-Line Pack Footer */}
          <div className="flex items-center justify-between gap-2 px-1 pt-0.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Layers className="w-3.5 h-3.5 text-[#E60023] shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold text-neutral-900 dark:text-white truncate">
                {post.title}
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-[#E60023] dark:text-rose-300 shrink-0 tabular-nums">
              {isPackPaid && post.packPricing?.priceInr ? `₹${post.packPricing.priceInr}` : 'Free'}
            </span>
          </div>
        </a>
      </article>
    );
  }

  return (
    <article
      ref={cardRef}
      itemScope
      itemType="https://schema.org/CreativeWork"
      className="group relative rounded-[20px] sm:rounded-[24px] overflow-hidden bg-transparent cursor-pointer shadow-[0_10px_28px_-10px_rgba(0,0,0,0.16),0_4px_12px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),0_4px_14px_-4px_rgba(0,0,0,0.35)] hover:shadow-[0_22px_45px_-12px_rgba(0,0,0,0.24),0_10px_20px_-8px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_24px_48px_-10px_rgba(0,0,0,0.72)] hover:-translate-y-1.5 hover:scale-[1.018] active:scale-[0.985] transition-all duration-300 ease-out will-change-transform select-none w-full"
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
        aria-label={`${post.title} - ${post.category} ${isPack ? `Prompt Pack (${packCount} Prompts)` : `AI ${isVideo ? 'Video' : 'Photo'} Prompt`}`}
        className="block relative w-full overflow-hidden bg-transparent focus:outline-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="sr-only">{post.title} - {post.category} {isPack ? `prompt pack with ${packCount} prompts` : 'copy paste prompt'}</span>
        {/* Premium Badge */}
        {post.isPremium && !isPack && (
          <div className={`absolute top-2.5 left-2.5 z-20 flex items-center justify-center w-7 h-7 rounded-full shadow-lg pointer-events-none ${
            isUnlocked && !isProUser
              ? 'bg-emerald-950/90 border border-emerald-400/60 text-emerald-300'
              : 'bg-black/85 border border-amber-400/60 text-amber-300'
          }`}>
            <Crown className={`w-3.5 h-3.5 ${isUnlocked && !isProUser ? 'fill-emerald-400 text-emerald-400' : 'fill-amber-400 text-amber-400'}`} />
          </div>
        )}

        {/* Prompt Pack Indicator */}
        {isPack && (
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-white text-[10px] font-bold shadow-lg border border-white/15 pointer-events-none tabular-nums">
            <Layers className="w-3 h-3 text-[#E60023]" />
            <span>{packCount} Pack</span>
            {isPackPaid && post.packPricing?.priceInr ? (
              <span className="text-amber-300 ml-0.5">₹{post.packPricing.priceInr}</span>
            ) : null}
          </div>
        )}

        {/* Video Indicator Badge */}
        {isVideo && !isPack && (
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 px-2 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[10px] font-bold shadow-lg border border-white/15 pointer-events-none">
            <Video className="w-3 h-3 text-[#E60023]" />
            <span>Video</span>
          </div>
        )}

        {/* Base Poster / Photo Layer (always shows poster immediately before/while video buffers) */}
        {inView && !isVideo && isMultiple ? (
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

        {/* Viewport-Only Autoplay Video Layer (zero network load or playback below the fold until scrolled into view) */}
        {isVideo && videoHasEnteredViewport && (
          <video
            ref={videoRef}
            key={activeVideoSrc}
            src={activeVideoSrc}
            poster={post.imageUrl ? getOptimizedImageUrl(post.imageUrl, 520) : undefined}
            autoPlay
            muted
            loop
            playsInline
            preload={isVideoVisible ? 'auto' : 'none'}
            onLoadedData={() => setVideoReady(true)}
            onPlaying={() => setVideoReady(true)}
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
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-300 z-10 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Dark Semi-Transparent Overlay with White Action Buttons (only for unlocked/free single cards) */}
        {!(post.isPremium && !isUnlocked) && !isPack && (
          <div className="hidden sm:flex absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto justify-center items-center gap-2 z-20 px-3">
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
