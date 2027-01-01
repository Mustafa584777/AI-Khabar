'use client';

import React, { useState, useEffect, useMemo, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PromptPackItem, PromptPost } from '@/types/prompt';
import { useApp } from '@/context/AppContext';
import { getOptimizedImageUrl, getPromptSlug, formatPromptForClipboard } from '@/lib/utils';
import { startRazorpayCheckout } from '@/lib/razorpay';
import { playCopySound } from '@/lib/copy-sound';
import { startRouteNavigation } from '@/lib/navigation';
import { isPackItemPremium } from '@/lib/pack-security';
import {
  Copy,
  Check,
  Lock,
  Printer,
  Download,
  Layers,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowUpRight,
  Crown,
  Loader2,
  Sparkles,
  Edit3,
  Wand2,
  BookOpen,
  HelpCircle,
  Lightbulb,
  ListOrdered,
} from 'lucide-react';

interface PromptPackDetailViewProps {
  post: PromptPost;
  onOpenLink?: (href: string, label: string, e: React.MouseEvent<HTMLAnchorElement>) => void;
}

type PackFilterKey =
  | 'all'
  | 'free'
  | 'boys'
  | 'girls'
  | 'couple'
  | 'easy'
  | 'portrait'
  | 'pose'
  | 'full-body'
  | 'step-by-step';

export const PromptPackDetailView = ({ post, onOpenLink }: PromptPackDetailViewProps) => {
  const router = useRouter();
  const {
    userAccount,
    openAuthModal,
    showToast,
    isPackUnlocked,
    addUnlockedPackId,
    setIsProCheckoutModalOpen,
    setSelectedPost,
    isActivePremiumUser,
  } = useApp();

  const pricing = post.packPricing || { accessType: 'free', includedInPro: true, allowPdfPrint: true };
  const isPaid = pricing.accessType === 'paid';
  const priceInr = Number(pricing.priceInr || 0);
  const originalPriceInr = Number(pricing.originalPriceInr || 0);
  const allowPdfPrint = pricing.allowPdfPrint !== false;
  const includedInPro = pricing.includedInPro !== false;

  const packSlug = getPromptSlug(post);
  const initialItems: PromptPackItem[] = useMemo(
    () =>
      (Array.isArray(post.packItems) ? [...post.packItems] : []).sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      ),
    [post.packItems]
  );

  const hasPerItemPremium = useMemo(
    () => initialItems.some((item) => Boolean(item.isPremium)),
    [initialItems]
  );
  const hasAnyLocked = isPaid || hasPerItemPremium;

  const [resolvedItems, setResolvedItems] = useState<PromptPackItem[]>(initialItems);
  const [serverUnlocked, setServerUnlocked] = useState<boolean>(!hasAnyLocked);
  const [isLoadingUnlock, setIsLoadingUnlock] = useState<boolean>(false);
  const [isCheckingOut, setIsCheckingOut] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<PackFilterKey>('all');
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const isDrawingPack = useMemo(
    () =>
      /coloring|colouring|drawing|outline/i.test(packSlug) ||
      initialItems.some((i) =>
        ['easy', 'portrait', 'pose', 'full-body', 'step-by-step'].includes(i.group || '')
      ),
    [packSlug, initialItems]
  );

  const clientEntitled = isPaid
    ? isPackUnlocked(post.id, pricing, packSlug)
    : isActivePremiumUser || isPackUnlocked(post.id, pricing, packSlug);
  const isUnlocked = !hasAnyLocked || serverUnlocked || clientEntitled;

  const checkItemLocked = useCallback(
    (item: PromptPackItem) => {
      if (isUnlocked) return false;
      return isPackItemPremium(item, post);
    },
    [isUnlocked, post]
  );

  // Reset when switching between packs inside modal
  useEffect(() => {
    setResolvedItems(initialItems);
    setActiveFilter('all');
    setActiveItemId(null);
    setServerUnlocked(!hasAnyLocked);
  }, [post.id, hasAnyLocked, initialItems]);

  const fetchUnlockedItems = useCallback(async () => {
    if (!hasAnyLocked) return;
    setIsLoadingUnlock(true);
    try {
      const params = new URLSearchParams();
      if (userAccount?.isLoggedIn && userAccount.email) params.set('email', userAccount.email);
      if (userAccount?.isLoggedIn && userAccount.id) params.set('userId', userAccount.id);

      const res = await fetch(
        `/api/packs/${encodeURIComponent(post.id)}/unlock`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userAccount?.isLoggedIn ? userAccount.email : undefined,
            userId: userAccount?.isLoggedIn ? userAccount.id : undefined,
          }),
          cache: 'no-store',
        }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data?.unlocked && Array.isArray(data.packItems)) {
        const merged = initialItems.map((orig) => {
          const found = data.packItems.find((item: PromptPackItem) => item.id === orig.id);
          return found ? { ...orig, promptText: found.promptText || orig.promptText, isLocked: false } : orig;
        });
        setResolvedItems(merged);
        setServerUnlocked(true);
      }
    } catch {
      // Keep public preview items if unlock fetch fails
    } finally {
      setIsLoadingUnlock(false);
    }
  }, [hasAnyLocked, initialItems, post.id, userAccount?.isLoggedIn, userAccount?.email, userAccount?.id]);

  useEffect(() => {
    if (!hasAnyLocked || !userAccount?.isLoggedIn) return;
    const hasMissingLockedText = initialItems.some(
      (item) => isPackItemPremium(item, post) && !item.promptText
    );
    if (clientEntitled && hasMissingLockedText) {
      void fetchUnlockedItems();
    }
  }, [hasAnyLocked, clientEntitled, userAccount?.isLoggedIn, initialItems, post, fetchUnlockedItems]);

  const scrollToTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    const modalEl = document.getElementById('fullscreen-prompt-view');
    if (modalEl) {
      modalEl.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openSingleItem = useCallback(
    (id: string) => {
      setActiveItemId(id);
      scrollToTop();
    },
    [scrollToTop]
  );

  const closeSingleItem = useCallback(() => {
    setActiveItemId(null);
  }, []);

  const copyTextSafely = useCallback(
    async (text: string, id: string, title: string) => {
      if (!text) return;
      const finalText = formatPromptForClipboard(text, isActivePremiumUser);
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(finalText);
          copied = true;
        }
      } catch {}
      if (!copied) {
        try {
          const textarea = document.createElement('textarea');
          textarea.value = finalText;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          copied = document.execCommand('copy');
          document.body.removeChild(textarea);
        } catch {}
      }
      if (copied) {
        playCopySound();
        setCopiedId(id);
        showToast(`Copied: ${title}`);
        window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
      } else {
        showToast('Could not copy prompt — select text manually.');
      }
    },
    [showToast, isActivePremiumUser]
  );

  const handleEditInEditor = useCallback(
    (text: string) => {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('promptcms_editor_preload', text);
        sessionStorage.setItem('promptcms_studio_tab', 'editor');
      }
      setSelectedPost(null);
      startRouteNavigation('/create', 'Opening AI Prompt Editor...');
      router.push('/create');
      showToast('Prompt loaded into Prompt Editor!');
    },
    [router, setSelectedPost, showToast]
  );

  const handleGenerateNewVersion = useCallback(
    (text: string) => {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(
          'promptcms_studio_preload',
          `generate a new version of this prompt: ${text}`
        );
        sessionStorage.setItem('promptcms_studio_tab', 'generator');
      }
      setSelectedPost(null);
      startRouteNavigation('/create', 'Opening Prompt Generator...');
      router.push('/create');
      showToast('Prompt loaded into Prompt Generator!');
    },
    [router, setSelectedPost, showToast]
  );

  const handleUnlockCheckout = useCallback(async () => {
    if (!isPaid || isCheckingOut) return;
    if (!userAccount?.isLoggedIn) {
      openAuthModal('signin');
      showToast('Sign in to unlock and save this pack to your account.');
      return;
    }

    setIsCheckingOut(true);
    try {
      await startRazorpayCheckout({
        amount: Math.round(priceInr * 100),
        currency: 'INR',
        name: 'ZeenaPrompt',
        description: `Unlock Prompt Pack: ${post.title}`,
        receipt: `pack_${post.id}_${Date.now()}`,
        prefill: {
          name: userAccount.name || userAccount.username || userAccount.email.split('@')[0],
          email: userAccount.email,
        },
        notes: {
          type: 'pack',
          packId: post.id,
          packSlug,
          plan: post.title,
          item: post.title,
          planTier: 'pack',
          userEmail: userAccount.email,
          userId: userAccount.id,
        },
        themeColor: '#18181b',
        onSuccess: async () => {
          addUnlockedPackId(post.id);
          addUnlockedPackId(packSlug);
          setServerUnlocked(true);
          await fetchUnlockedItems();
          showToast('Pack unlocked! All prompts are now ready to copy and print.');
          setIsCheckingOut(false);
        },
        onFailure: (err) => {
          setIsCheckingOut(false);
          if (err?.message && err.message.toLowerCase().includes('cancel')) return;
          showToast(err?.message || 'Payment could not be completed. Please try again.');
        },
        onDismiss: () => {
          setIsCheckingOut(false);
        },
      });
    } catch {
      setIsCheckingOut(false);
    }
  }, [
    isPaid,
    isCheckingOut,
    userAccount,
    openAuthModal,
    showToast,
    priceInr,
    post.title,
    post.id,
    packSlug,
    addUnlockedPackId,
    fetchUnlockedItems,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-pack-sheet');
      setSinglePrintId(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      document.body.classList.remove('printing-pack-sheet');
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  const triggerIsolatedPrint = useCallback(() => {
    if (typeof window === 'undefined') return;
    document.body.classList.add('printing-pack-sheet');
    window.print();
  }, []);

  const handlePrintPdf = useCallback(() => {
    setSinglePrintId(null);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => triggerIsolatedPrint(), 60);
    }
  }, [triggerIsolatedPrint]);

  const handlePrintSingleSheet = useCallback(
    (id: string) => {
      setSinglePrintId(id);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          triggerIsolatedPrint();
        }, 80);
      }
    },
    [triggerIsolatedPrint]
  );

  const handleDownloadImage = useCallback(
    async (imageUrl: string, itemId: string, title: string) => {
      if (!imageUrl || downloadingId) return;
      setDownloadingId(itemId);
      const extMatch = imageUrl.match(/\.(png|jpg|jpeg|webp)(?:\?|$)/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'png';
      const safeName = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 64);
      const fileName = `${safeName || 'zeena-prompt-sheet'}.${ext}`;
      try {
        const res = await fetch(imageUrl);
        if (!res.ok) throw new Error('download_failed');
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
        showToast(`Downloaded: ${title}`);
      } catch {
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = fileName;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
        showToast(`Opened sheet: ${title}`);
      } finally {
        setDownloadingId(null);
      }
    },
    [downloadingId, showToast]
  );

  const freeCount = useMemo(
    () => resolvedItems.filter((i) => !isPackItemPremium(i, post)).length,
    [resolvedItems, post]
  );
  const lockedCount = useMemo(
    () => resolvedItems.filter((i) => isPackItemPremium(i, post)).length,
    [resolvedItems, post]
  );

  const toolsList = useMemo(() => {
    const unique = new Set<string>();
    resolvedItems.forEach((item) => {
      if (item.tool) {
        item.tool
          .split(/[·,&/]+/)
          .map((t) => t.trim())
          .filter(Boolean)
          .forEach((t) => unique.add(t));
      }
    });
    if (unique.size === 0) return post.preferredAi || post.aiTool || 'Gemini & ChatGPT';
    return Array.from(unique).slice(0, 3).join(' · ');
  }, [resolvedItems, post.preferredAi, post.aiTool]);

  const availableTabs = useMemo(() => {
    const tabs: Array<{ key: PackFilterKey; label: string; count: number }> = [
      { key: 'all', label: isDrawingPack ? 'All Sheets' : 'All Prompts', count: resolvedItems.length },
    ];
    if (hasAnyLocked && !isUnlocked && freeCount > 0 && freeCount < resolvedItems.length) {
      tabs.push({ key: 'free', label: isPaid ? 'Free Preview' : 'Free', count: freeCount });
    }
    const groupDefs: Array<{ key: PackFilterKey; label: string }> = [
      { key: 'boys', label: 'Boys' },
      { key: 'girls', label: 'Girls' },
      { key: 'couple', label: 'Couple' },
      { key: 'easy', label: 'Easy & Kids' },
      { key: 'portrait', label: 'Portraits' },
      { key: 'pose', label: 'Boss Poses' },
      { key: 'full-body', label: 'Full Body' },
      { key: 'step-by-step', label: 'Step-by-Step' },
    ];
    for (const def of groupDefs) {
      const count = resolvedItems.filter((i) => i.group === def.key).length;
      if (count > 0) tabs.push({ key: def.key, label: def.label, count });
    }
    return tabs;
  }, [resolvedItems, hasAnyLocked, isPaid, isUnlocked, freeCount, isDrawingPack]);

  const visibleItems = useMemo(() => {
    switch (activeFilter) {
      case 'free':
        return resolvedItems.filter((i) => !isPackItemPremium(i, post));
      case 'all':
        return resolvedItems;
      default:
        return resolvedItems.filter((i) => i.group === activeFilter);
    }
  }, [activeFilter, resolvedItems, post]);

  const activeItemIndex = useMemo(() => {
    if (!activeItemId) return -1;
    return resolvedItems.findIndex((i) => i.id === activeItemId);
  }, [activeItemId, resolvedItems]);

  const activeItem = activeItemIndex >= 0 ? resolvedItems[activeItemIndex] : null;

  const goPrevItem = useCallback(() => {
    if (resolvedItems.length < 2 || activeItemIndex < 0) return;
    const prevIdx = (activeItemIndex - 1 + resolvedItems.length) % resolvedItems.length;
    setActiveItemId(resolvedItems[prevIdx].id);
  }, [resolvedItems, activeItemIndex]);

  const goNextItem = useCallback(() => {
    if (resolvedItems.length < 2 || activeItemIndex < 0) return;
    const nextIdx = (activeItemIndex + 1) % resolvedItems.length;
    setActiveItemId(resolvedItems[nextIdx].id);
  }, [resolvedItems, activeItemIndex]);

  // Keyboard navigation while viewing a single pack prompt card
  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrevItem();
      else if (e.key === 'ArrowRight') goNextItem();
      else if (e.key === 'Escape') closeSingleItem();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem, goPrevItem, goNextItem, closeSingleItem]);

  const printItems = useMemo(
    () => (singlePrintId ? resolvedItems.filter((i) => i.id === singlePrintId) : resolvedItems),
    [singlePrintId, resolvedItems]
  );

  const hasArticle = Boolean(post.articleContent?.trim() || post.seoDescription?.trim());
  const hasSteps = Array.isArray(post.howToSteps) && post.howToSteps.length > 0;
  const hasTips = Array.isArray(post.expertTips) && post.expertTips.length > 0;
  const hasFaqs = Array.isArray(post.faqs) && post.faqs.length > 0;
  const hasRelatedLinks = Array.isArray(post.relatedLinks) && post.relatedLinks.length > 0;

  return (
    <div className="space-y-6">
      {/* Screen View */}
      <div className="print:hidden space-y-6">
        {/* Compact Editorial Pack Header OR Active Single Prompt Card View */}
        {activeItem ? (
          <section className="space-y-4">
            {/* Sub-header navigation back to full pack grid */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={closeSingleItem}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 shadow-xs transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All {resolvedItems.length} Prompts in Pack</span>
              </button>

              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mr-1 tabular-nums">
                  #{activeItemIndex + 1} of {resolvedItems.length}
                </span>
                {resolvedItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrevItem}
                      aria-label="Previous prompt in pack"
                      className="p-2 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNextItem}
                      aria-label="Next prompt in pack"
                      className="p-2 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* TRUE Single Prompt Card Layout (mirrors PromptDetailModal single card) */}
            {(() => {
              const itemIsLocked = checkItemLocked(activeItem);
              const hasPrompt = Boolean(activeItem.promptText && activeItem.promptText.trim());
              const showPromptText = !itemIsLocked && hasPrompt;
              const isCopied = copiedId === activeItem.id;
              const imgSrc = activeItem.imageUrl
                ? getOptimizedImageUrl(activeItem.imageUrl, 1200)
                : '';

              return (
                <article
                  key={activeItem.id}
                  className="bg-white dark:bg-neutral-900 rounded-[28px] sm:rounded-[34px] shadow-xl border border-neutral-200/80 dark:border-neutral-800 overflow-hidden"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
                    {/* Left Column: Full-size Image Showcase */}
                    <div
                      onContextMenu={(e) => e.preventDefault()}
                      className={`lg:col-span-7 relative select-none overflow-hidden flex items-center justify-center ${
                        isDrawingPack
                          ? 'bg-white border-b lg:border-b-0 lg:border-r border-neutral-200/70 p-4'
                          : 'bg-neutral-100 dark:bg-neutral-800'
                      }`}
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={activeItem.imageAlt || activeItem.title}
                          referrerPolicy="no-referrer"
                          className={
                            isDrawingPack
                              ? 'w-full max-h-[75vh] object-contain bg-white'
                              : 'w-full max-h-[78vh] object-cover object-top'
                          }
                        />
                      ) : (
                        <div className="w-full aspect-[3/4] flex items-center justify-center text-neutral-400">
                          <Sparkles className="w-10 h-10 opacity-40" />
                        </div>
                      )}

                      <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-white text-[11px] font-medium tabular-nums">
                        <span>#{activeItemIndex + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {itemIsLocked
                            ? 'Premium'
                            : isPaid && activeItem.isFreePreview
                              ? 'Free Preview'
                              : 'Free'}
                        </span>
                      </div>

                      {resolvedItems.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={goPrevItem}
                            aria-label="Previous prompt"
                            className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-sm transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            type="button"
                            onClick={goNextItem}
                            aria-label="Next prompt"
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-sm transition-colors cursor-pointer"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Right Column: Single Prompt Actions & Copy Box */}
                    <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col gap-5 justify-between">
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E60023] truncate">
                            {post.title}
                          </p>
                          <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white leading-snug [text-wrap:balance]">
                            {activeItem.title}
                          </h2>
                          {activeItem.caption && (
                            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                              {activeItem.caption}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400 pt-1">
                            <span>
                              {activeItem.tool || post.preferredAi || post.aiTool || 'Gemini & ChatGPT'}
                            </span>
                            {activeItem.aspectRatio && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{activeItem.aspectRatio}</span>
                              </>
                            )}
                            {activeItem.group &&
                              activeItem.group !== 'all' &&
                              activeItem.group !== 'general' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="capitalize">{activeItem.group}</span>
                                </>
                              )}
                          </div>
                        </div>

                        {/* Drawing Pack Download / Print A4 Buttons */}
                        {!itemIsLocked && activeItem.imageUrl && isDrawingPack && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadImage(
                                  activeItem.imageUrl,
                                  activeItem.id,
                                  activeItem.title
                                )
                              }
                              disabled={downloadingId === activeItem.id}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                            >
                              {downloadingId === activeItem.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>Download</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePrintSingleSheet(activeItem.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Print A4</span>
                            </button>
                          </div>
                        )}

                        {/* Dark Monospace Prompt Box (Matches Single Prompt Card) */}
                        {showPromptText ? (
                          <div className="relative rounded-2xl bg-neutral-950 text-neutral-100 p-4 sm:p-5 font-mono text-xs sm:text-sm leading-relaxed border border-neutral-800 shadow-inner">
                            <p className="whitespace-pre-wrap select-all selection:bg-red-600 selection:text-white max-h-[260px] overflow-y-auto">
                              {activeItem.promptText}
                            </p>

                            <div className="mt-4 pt-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-2.5">
                              <span className="text-[11px] text-neutral-400 font-sans tabular-nums">
                                {activeItem.promptText.length} chars
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleEditInEditor(activeItem.promptText)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-700 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-red-500" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleGenerateNewVersion(activeItem.promptText)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-700 cursor-pointer"
                                >
                                  <Wand2 className="w-3.5 h-3.5 text-amber-500" />
                                  <span>Remix</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyTextSafely(
                                      activeItem.promptText,
                                      activeItem.id,
                                      activeItem.title
                                    )
                                  }
                                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold shadow-md transition-colors cursor-pointer ${
                                    isCopied
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-[#E60023] hover:bg-[#ad081b] text-white'
                                  }`}
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy Prompt</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : itemIsLocked ? (
                          <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-dashed border-neutral-300 dark:border-neutral-700 p-4 space-y-3">
                            <div className="space-y-2 select-none" aria-hidden="true">
                              <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-800 w-11/12 blur-[2px]" />
                              <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-800 w-full blur-[2px]" />
                              <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-800 w-4/5 blur-[2px]" />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (isPaid) {
                                  void handleUnlockCheckout();
                                } else if (!userAccount?.isLoggedIn) {
                                  openAuthModal('signin');
                                } else {
                                  setIsProCheckoutModalOpen(true);
                                }
                              }}
                              disabled={isCheckingOut}
                              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                            >
                              {isPaid ? <Lock className="w-4 h-4" /> : <Crown className="w-4 h-4" />}
                              <span>
                                {isPaid
                                  ? `Unlock Full Pack (${lockedCount} locked) — ₹${priceInr}`
                                  : `Unlock Premium Prompt with Pro`}
                              </span>
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-4 text-xs text-neutral-500 flex items-center gap-2">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Loading your unlocked prompt...</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5 pt-2">
                        <Link
                          href="/free-gemini-watermark-remover-online"
                          onClick={() => setSelectedPost(null)}
                          className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-600 hover:from-pink-600 hover:via-fuchsia-600 hover:to-violet-700 text-white font-bold text-xs sm:text-sm text-center flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.99]"
                        >
                          <Wand2 className="w-4 h-4 shrink-0" />
                          <span>Try Free Gemini Watermark Remover Tool</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })()}
          </section>
        ) : (
          /* Compact Pack Header (brings visual cards right above the fold!) */
          <section className="bg-white dark:bg-neutral-900 rounded-[24px] sm:rounded-[30px] border border-neutral-200/80 dark:border-neutral-800 shadow-xs px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E60023]">
                  <Layers className="w-3.5 h-3.5" />
                  <span>{isPaid ? 'Curated Prompt Pack' : 'Free Prompt Pack'}</span>
                </div>

                <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white leading-[1.2] [text-wrap:balance]">
                  {post.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-neutral-500 dark:text-neutral-400 tabular-nums">
                  <span>{resolvedItems.length} Prompts</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {hasAnyLocked
                      ? isUnlocked
                        ? 'All Unlocked'
                        : isPaid
                          ? `${freeCount} Free Preview`
                          : `${freeCount} Free · ${lockedCount} Premium`
                      : 'All Free'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{toolsList}</span>
                  {allowPdfPrint && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Printable PDF</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="text-neutral-700 dark:text-neutral-300">
                    Tap any card to open &amp; copy
                  </span>
                </div>
              </div>

              {/* Compact Right Actions */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {isPaid && !isUnlocked ? (
                  <>
                    <button
                      type="button"
                      onClick={handleUnlockCheckout}
                      disabled={isCheckingOut || isLoadingUnlock}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#E60023] hover:bg-[#ad081b] text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isCheckingOut ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Opening Checkout...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>
                            Unlock — ₹{priceInr}
                            {originalPriceInr > priceInr ? (
                              <span className="ml-1 line-through text-white/70 font-normal">
                                ₹{originalPriceInr}
                              </span>
                            ) : null}
                          </span>
                        </>
                      )}
                    </button>

                    {allowPdfPrint && (
                      <button
                        type="button"
                        onClick={handlePrintPdf}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 font-medium text-xs sm:text-sm transition-colors cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Free PDF</span>
                      </button>
                    )}

                    {includedInPro && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!userAccount?.isLoggedIn) {
                            openAuthModal('signin');
                          } else {
                            setIsProCheckoutModalOpen(true);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-500" />
                        <span>Free with Pro</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {!isPaid && hasPerItemPremium && !isUnlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!userAccount?.isLoggedIn) {
                            openAuthModal('signin');
                          } else {
                            setIsProCheckoutModalOpen(true);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
                      >
                        <Crown className="w-4 h-4" />
                        <span>Unlock {lockedCount} Premium</span>
                      </button>
                    )}
                    {allowPdfPrint && (
                      <button
                        type="button"
                        onClick={handlePrintPdf}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#E60023] hover:bg-[#ad081b] text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>{isDrawingPack ? 'Save A4 PDF Book' : 'Print / Save PDF'}</span>
                      </button>
                    )}
                    {isPaid && isUnlocked && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <Check className="w-4 h-4" />
                        <span>Unlocked</span>
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Section Heading when inside Single Card view */}
        {activeItem && (
          <div className="flex items-center justify-between gap-2 pt-2">
            <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white tracking-tight">
              More prompts in this pack ({resolvedItems.length})
            </h3>
            {allowPdfPrint && (
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E60023] hover:underline cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Full Pack PDF</span>
              </button>
            )}
          </div>
        )}

        {/* Minimal Filter Tabs */}
        {availableTabs.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
            {availableTabs.map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors tabular-nums cursor-pointer ${
                    isActive
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>
        )}

        {/* Compact Pinterest-Style Prompt Cards Grid (click any card to open as Single Prompt Card!) */}
        <section
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"
          aria-label="Prompt pack cards"
        >
          {visibleItems.map((item, idx) => {
            const itemIsLocked = checkItemLocked(item);
            const hasPrompt = Boolean(item.promptText && item.promptText.trim());
            const isCopied = copiedId === item.id;
            const isSelected = activeItem?.id === item.id;
            const imgSrc = item.imageUrl ? getOptimizedImageUrl(item.imageUrl, 600) : '';
            const origIndex = resolvedItems.findIndex((x) => x.id === item.id);

            return (
              <article
                key={item.id || `pack-item-${idx}`}
                onClick={() => openSingleItem(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openSingleItem(item.id);
                  }
                }}
                className={`group bg-white dark:bg-neutral-900 rounded-2xl border overflow-hidden flex flex-col cursor-pointer transition-all hover:shadow-md ${
                  isSelected
                    ? 'border-[#E60023] ring-2 ring-[#E60023]/30'
                    : 'border-neutral-200/80 dark:border-neutral-800'
                }`}
              >
                {/* Clean 3:4 Visual Card Frame */}
                <div
                  className={`relative aspect-[3/4] w-full overflow-hidden ${
                    isDrawingPack ? 'bg-white p-1.5' : 'bg-neutral-100 dark:bg-neutral-800'
                  }`}
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={item.imageAlt || item.title}
                      loading={idx < 4 ? 'eager' : 'lazy'}
                      referrerPolicy="no-referrer"
                      className={
                        isDrawingPack
                          ? 'w-full h-full object-contain bg-white transition-transform duration-300 group-hover:scale-[1.03]'
                          : 'w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]'
                      }
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-400">
                      <Sparkles className="w-7 h-7 opacity-40" />
                    </div>
                  )}

                  {/* Top-left compact badge */}
                  <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-white text-[10px] font-medium tabular-nums">
                    <span>#{origIndex >= 0 ? origIndex + 1 : idx + 1}</span>
                    {itemIsLocked && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                  </div>

                  {/* Quick Copy button top-right */}
                  {!itemIsLocked && hasPrompt && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void copyTextSafely(item.promptText, item.id, item.title);
                      }}
                      title="Quick copy prompt"
                      aria-label={`Copy prompt: ${item.title}`}
                      className={`absolute top-2 right-2 p-2 rounded-full shadow-md backdrop-blur-md transition-all cursor-pointer ${
                        isCopied
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white/90 hover:bg-[#E60023] text-neutral-800 hover:text-white'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}

                  {/* Locked bottom pill */}
                  {itemIsLocked && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2.5 flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-white">
                        {isPaid ? 'Locked' : 'Premium'}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E60023] text-white inline-flex items-center gap-1">
                        {isPaid ? (
                          `₹${priceInr}`
                        ) : (
                          <>
                            <Crown className="w-2.5 h-2.5" />
                            <span>Pro</span>
                          </>
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Compact Card Caption */}
                <div className="p-2.5 sm:p-3 flex flex-col gap-1">
                  <h3 className="text-xs sm:text-[13px] font-semibold text-neutral-900 dark:text-white leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <div className="flex items-center justify-between gap-1 text-[10px] text-neutral-500 dark:text-neutral-400">
                    <span className="truncate">
                      {item.tool || post.preferredAi || 'Gemini'}
                    </span>
                    <span className="text-[#E60023] font-semibold shrink-0">
                      {isSelected ? 'Viewing' : 'Open →'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Compact Related Links Strip (keeps internal silo link equity immediately visible) */}
        {hasRelatedLinks && (
          <section className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mr-1">
              Related:
            </span>
            {post.relatedLinks!.map((link, idx) => (
              <a
                key={`rel-${idx}`}
                href={link.href}
                data-in-memory-link="true"
                onClick={(e) => {
                  if (onOpenLink) onOpenLink(link.href, link.label, e);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 text-[11px] sm:text-xs font-medium text-neutral-700 dark:text-neutral-200 transition-colors"
              >
                <span>{link.label}</span>
                <ArrowUpRight className="w-3 h-3 text-neutral-400" />
              </a>
            ))}
          </section>
        )}

        {/* COLLAPSIBLE SEO Guide & Full Prompt Text Accordion (Native <details> = 100% SSR HTML, Googlebot-indexed cleanly without cluttering visual scroll!) */}
        {(hasArticle || hasSteps || hasTips || hasFaqs) && (
          <section
            className="bg-white dark:bg-neutral-900 rounded-[24px] border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-200/80 dark:divide-neutral-800 overflow-hidden"
            aria-label="Prompt pack guide and FAQs"
          >
            {/* 1. Full Overview & Crawlable Text Prompt List */}
            {hasArticle && (
              <details className="group">
                <summary className="list-none cursor-pointer flex items-center justify-between gap-3 px-5 py-4 sm:px-6 text-sm font-bold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                  <span className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-[#E60023] shrink-0" />
                    <span>About this pack &amp; full text prompts ({resolvedItems.length})</span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-5 sm:px-6 space-y-4 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  <p>{post.articleContent?.trim() || post.seoDescription?.trim()}</p>
                  <div className="space-y-3 pt-1">
                    {resolvedItems.map((item, idx) => {
                      const itemIsLocked = checkItemLocked(item);
                      return (
                        <div
                          key={`seo-item-${item.id || idx}`}
                          className="rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200/70 dark:border-neutral-800 p-3.5 space-y-1.5"
                        >
                          <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white">
                            {idx + 1}. {item.title}
                          </h3>
                          {item.caption && (
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                              {item.caption}
                            </p>
                          )}
                          {!itemIsLocked && item.promptText ? (
                            <p className="text-xs text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap select-text leading-relaxed">
                              {item.promptText}
                            </p>
                          ) : (
                            <p className="text-xs italic text-neutral-500">
                              Locked prompt — unlock this pack to reveal and copy.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </details>
            )}

            {/* 2. How to Use Steps */}
            {hasSteps && (
              <details className="group">
                <summary className="list-none cursor-pointer flex items-center justify-between gap-3 px-5 py-4 sm:px-6 text-sm font-bold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                  <span className="flex items-center gap-2.5">
                    <ListOrdered className="w-4 h-4 text-[#E60023] shrink-0" />
                    <span>How to use this prompt pack</span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-5 sm:px-6">
                  <ol className="space-y-2 list-decimal list-inside text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {post.howToSteps!.map((step, idx) => (
                      <li key={`step-${idx}`}>{step}</li>
                    ))}
                  </ol>
                </div>
              </details>
            )}

            {/* 3. Expert Tips */}
            {hasTips && (
              <details className="group">
                <summary className="list-none cursor-pointer flex items-center justify-between gap-3 px-5 py-4 sm:px-6 text-sm font-bold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                  <span className="flex items-center gap-2.5">
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Pro tips for realistic results</span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-5 sm:px-6">
                  <ul className="space-y-2 list-disc list-inside text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {post.expertTips!.map((tip, idx) => (
                      <li key={`tip-${idx}`}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </details>
            )}

            {/* 4. FAQs (Native <details> keeps 100% of answers in initial SSR HTML) */}
            {hasFaqs && (
              <details className="group">
                <summary className="list-none cursor-pointer flex items-center justify-between gap-3 px-5 py-4 sm:px-6 text-sm font-bold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                  <span className="flex items-center gap-2.5">
                    <HelpCircle className="w-4 h-4 text-[#E60023] shrink-0" />
                    <span>Frequently Asked Questions ({post.faqs!.length})</span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-5 sm:px-6 divide-y divide-neutral-200/70 dark:divide-neutral-800">
                  {post.faqs!.map((faq, idx) => (
                    <div key={`faq-${idx}`} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <h3 className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-white">
                        {faq.question}
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </section>
        )}
      </div>

      {/* Dedicated Printable PDF Sheet portaled directly to body (zero homepage/header/footer bleed) */}
      {isClient &&
        createPortal(
          <div id="pack-print-sheet" className="hidden print:block text-black bg-white">
            {isDrawingPack ? (
              <div>
                {!singlePrintId && (
                  <div className="p-6 space-y-4 border-b border-neutral-300 [break-after:page]">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-600">
                      Zeena Prompt · Printable A4 Coloring &amp; Drawing Book
                    </p>
                    <h1 className="text-2xl font-bold text-black leading-tight">{post.title}</h1>
                    <p className="text-xs text-neutral-700 max-w-2xl leading-relaxed">
                      {post.seoDescription || post.promptText}
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      https://zeenaprompt.com/{packSlug} · {printItems.length} Unique Printable Outline Sheets (A4 300 DPI ready)
                    </p>
                    <div className="grid grid-cols-3 gap-3 pt-4">
                      {printItems.map((item, idx) => (
                        <div key={`toc-${item.id || idx}`} className="border border-neutral-300 rounded-lg p-2 text-center">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.imageAlt || item.title}
                              className="w-full h-32 object-contain bg-white"
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <p className="text-[10px] font-semibold text-neutral-800 mt-1 line-clamp-1">
                            {idx + 1}. {item.title}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {printItems.map((item, idx) => {
                  const itemIsLocked = checkItemLocked(item);
                  return (
                    <div
                      key={`print-a4-${item.id || idx}`}
                      className="p-3 flex flex-col items-center justify-between min-h-[95vh] [break-inside:avoid] [break-after:page] last:[break-after:auto]"
                    >
                      <div className="w-full flex items-center justify-between border-b border-neutral-300 pb-2 mb-2">
                        <span className="text-xs font-bold text-black">
                          Sheet #{idx + 1}: {item.title}
                        </span>
                        <span className="text-[10px] text-neutral-500">zeenaprompt.com/{packSlug}</span>
                      </div>
                      {item.imageUrl && !itemIsLocked ? (
                        <img
                          src={item.imageUrl}
                          alt={item.imageAlt || item.title}
                          className="w-full max-h-[82vh] object-contain bg-white my-auto"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <p className="text-xs italic text-neutral-600 my-auto">
                          Unlock this sheet at https://zeenaprompt.com/{packSlug} to print.
                        </p>
                      )}
                      <div className="w-full flex items-center justify-between border-t border-neutral-200 pt-2 mt-2 text-[10px] text-neutral-500">
                        <span>{item.caption || 'Clean black & white outline ready for coloring or drawing practice'}</span>
                        <span>A4 Printable</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="border-b-2 border-neutral-900 pb-3">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-600">
                    Zeena Prompt Pack · Printable PDF Sheet
                  </p>
                  <h1 className="text-xl font-bold text-black leading-snug mt-0.5">{post.title}</h1>
                  <p className="text-[10px] text-neutral-600 mt-0.5">
                    https://zeenaprompt.com/{packSlug} · {printItems.length} Prompts
                  </p>
                </div>

                <div className="space-y-3">
                  {printItems.map((item, idx) => {
                    const itemIsLocked = checkItemLocked(item);
                    return (
                      <div
                        key={`print-${item.id || idx}`}
                        className="border border-neutral-300 rounded-xl p-3 flex gap-3 items-start break-inside-avoid"
                      >
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.imageAlt || item.title}
                            className="w-20 h-28 object-cover object-top rounded-lg shrink-0 border border-neutral-200"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="text-[10px] font-semibold text-neutral-500">
                            Prompt #{idx + 1} · {item.tool || post.preferredAi || post.aiTool || 'Gemini & ChatGPT'}
                            {item.aspectRatio ? ` · ${item.aspectRatio}` : ''}
                          </div>
                          <h2 className="text-sm font-bold text-black leading-snug">{item.title}</h2>
                          {item.caption && (
                            <p className="text-[10px] text-neutral-600 leading-snug">{item.caption}</p>
                          )}
                          {!itemIsLocked && item.promptText ? (
                            <p className="text-[10.5px] leading-[1.45] text-neutral-900 bg-neutral-100 px-2.5 py-2 rounded-lg whitespace-pre-wrap">
                              {item.promptText}
                            </p>
                          ) : (
                            <p className="text-[10.5px] italic text-neutral-600 bg-neutral-100 px-2.5 py-2 rounded-lg">
                              Locked prompt — unlock this pack at https://zeenaprompt.com/{packSlug} to copy and print.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
