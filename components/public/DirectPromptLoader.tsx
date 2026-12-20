'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/public/Header';
import { PromptGrid } from '@/components/public/PromptGrid';
import { Footer } from '@/components/public/Footer';
import { BottomNav } from '@/components/public/BottomNav';
import { PromptDetailModal } from '@/components/public/PromptDetailModal';
import { SmartRouteSkeleton } from '@/components/public/SmartRouteSkeleton';
import { findPostBySlugOrId } from '@/lib/utils';
import { Sparkles } from 'lucide-react';
import { PromptPost } from '@/types/prompt';

const UserDashboard = dynamic(() => import('@/components/public/UserDashboard').then((m) => m.UserDashboard), { ssr: false });
const AIStudioTool = dynamic(() => import('@/components/public/AIStudioTool').then((m) => m.AIStudioTool), { ssr: false });
const AdminLayout = dynamic(() => import('@/components/admin/AdminLayout').then((m) => m.AdminLayout), { ssr: false });

const PROMPT_DETAIL_CACHE_KEY = 'auraprompt_prompt_detail_cache_v1';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function safeDecodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw).toLowerCase().trim();
  } catch {
    return String(raw || '').toLowerCase().trim();
  }
}

function readCachedPrompt(idOrSlug: string): PromptPost | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PROMPT_DETAIL_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { post: PromptPost; savedAt: number }>;
    const key = safeDecodeSlug(idOrSlug);
    const entry = map[key];
    if (!entry || !entry.post) return null;
    if (Date.now() - entry.savedAt > SEVEN_DAYS_MS) return null;
    return entry.post;
  } catch {
    return null;
  }
}

function writeCachedPrompt(idOrSlug: string, post: PromptPost) {
  if (typeof window === 'undefined' || !post) return;
  try {
    const raw = localStorage.getItem(PROMPT_DETAIL_CACHE_KEY);
    const map: Record<string, { post: PromptPost; savedAt: number }> = raw ? JSON.parse(raw) : {};
    const key = safeDecodeSlug(idOrSlug);
    map[key] = { post, savedAt: Date.now() };
    const entries = Object.entries(map);
    if (entries.length > 100) {
      entries.sort((a, b) => b[1].savedAt - a[1].savedAt);
      const trimmed = Object.fromEntries(entries.slice(0, 80));
      localStorage.setItem(PROMPT_DETAIL_CACHE_KEY, JSON.stringify(trimmed));
    } else {
      localStorage.setItem(PROMPT_DETAIL_CACHE_KEY, JSON.stringify(map));
    }
  } catch {}
}

export function DirectPromptLoader({
  id,
  initialPost,
}: {
  id: string;
  initialPost?: PromptPost | null;
}) {
  const router = useRouter();
  const { posts, selectedPost, setSelectedPost, currentView, setIsDirectRouteHost, ensureFullCatalogLoaded } = useApp();
  const initializedIdRef = useRef<string | null>(null);

  useEffect(() => {
    setIsDirectRouteHost(true);
    return () => {
      setIsDirectRouteHost(false);
    };
  }, [setIsDirectRouteHost]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const rawBrowserPath = window.location.pathname || '/';
    const browserSlug = rawBrowserPath.replace(/^\/+/, '').split('/')[0] || '';
    const activeSlug = browserSlug || id;

    // Never clobber an active shallow recommended prompt exploration when catalog updates
    if (window.history.state?.isShallowModal && initializedIdRef.current) {
      return;
    }

    // Only initialize ONCE per target slug so closing or selecting recommended cards never snaps back to initialPost
    if (initializedIdRef.current === activeSlug) return;

    const pushDirectPromptHistory = (post: PromptPost) => {
      if (typeof window !== 'undefined' && post) {
        const currentState =
          window.history.state && typeof window.history.state === 'object'
            ? (window.history.state as Record<string, unknown>)
            : {};
        const isCurrentShallow = Boolean(currentState.isShallowModal);
        window.history.replaceState(
          {
            ...currentState,
            postId: post.id,
            selectedPostId: post.id,
            isPromptDetail: true,
            isShallowModal: isCurrentShallow,
            shallowOriginPath: isCurrentShallow ? currentState.shallowOriginPath : undefined,
            shallowDepth: isCurrentShallow ? currentState.shallowDepth : 0,
          },
          '',
          window.location.href
        );
      }
    };

    const matchesRouteInitial =
      Boolean(initialPost) &&
      (!browserSlug || safeDecodeSlug(browserSlug) === safeDecodeSlug(id));

    if (matchesRouteInitial && initialPost) {
      initializedIdRef.current = activeSlug;
      setSelectedPost(initialPost);
      writeCachedPrompt(activeSlug, initialPost);
      pushDirectPromptHistory(initialPost);
      return;
    }

    if (!activeSlug) return;

    const findMatch = (list: PromptPost[]) => findPostBySlugOrId(list, activeSlug);

    const matched = findMatch(posts);
    if (matched) {
      initializedIdRef.current = activeSlug;
      setSelectedPost(matched);
      writeCachedPrompt(activeSlug, matched);
      pushDirectPromptHistory(matched);
      return;
    }

    const cached = readCachedPrompt(activeSlug);
    if (cached) {
      initializedIdRef.current = activeSlug;
      setSelectedPost(cached);
      pushDirectPromptHistory(cached);
      return;
    }

    let cancelled = false;
    ensureFullCatalogLoaded().then((allPosts) => {
      if (cancelled || initializedIdRef.current === activeSlug) return;
      const deepMatch = findMatch(allPosts);
      if (deepMatch) {
        initializedIdRef.current = activeSlug;
        setSelectedPost(deepMatch);
        writeCachedPrompt(activeSlug, deepMatch);
        pushDirectPromptHistory(deepMatch);
        return;
      }

      fetch(`/api/posts/${encodeURIComponent(activeSlug)}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(res)))
        .then((data) => {
          if (!cancelled && data && data.post && initializedIdRef.current !== activeSlug) {
            initializedIdRef.current = activeSlug;
            setSelectedPost(data.post);
            writeCachedPrompt(activeSlug, data.post);
            pushDirectPromptHistory(data.post);
          }
        })
        .catch(() => {});
    });

    return () => {
      cancelled = true;
    };
  }, [id, initialPost, posts, setSelectedPost, ensureFullCatalogLoaded]);

  if (currentView === 'admin') {
    return <AdminLayout />;
  }

  if (currentView === 'user-dashboard') {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans transition-colors flex flex-col">
        <UserDashboard />
        <BottomNav />
      </div>
    );
  }

  if (currentView === 'for-you') {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans transition-colors flex flex-col pb-20 sm:pb-8">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-6">
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#E60023]" />
              <span>For You (Personalized Feed)</span>
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Curated visual prompt cards tailored strictly to your creative taste profile, bookmark history, and aesthetic preferences.
            </p>
          </div>
          <PromptGrid />
        </div>
        <BottomNav />
      </div>
    );
  }

  if (currentView === 'studio-tool') {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans transition-colors flex flex-col">
        <Header />
        <AIStudioTool />
        <BottomNav />
      </div>
    );
  }

  const activePost = selectedPost || initialPost;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans flex flex-col pb-20 sm:pb-8">
      <Header />
      <main className="flex-1 w-full">
        {!activePost ? (
          <SmartRouteSkeleton
            targetUrl={`/${id}`}
            label="Opening Prompt Card..."
            isFullScreenOverlay={false}
          />
        ) : (
          <PromptDetailModal inlinePost={activePost} isDirectRoute />
        )}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
