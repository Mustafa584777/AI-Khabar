'use client';

import React, { useState, useEffect, useMemo, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { PromptPackItem, PromptPost } from '@/types/prompt';
import { useApp } from '@/context/AppContext';
import { getOptimizedImageUrl, getPromptSlug } from '@/lib/utils';
import { startRazorpayCheckout } from '@/lib/razorpay';
import { playCopySound } from '@/lib/copy-sound';
import {
  Copy,
  Check,
  Lock,
  Printer,
  Download,
  Layers,
  ChevronDown,
  ArrowUpRight,
  Crown,
  Loader2,
  Sparkles,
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
  const {
    userAccount,
    openAuthModal,
    showToast,
    isPackUnlocked,
    addUnlockedPackId,
    setIsProCheckoutModalOpen,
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

  const [resolvedItems, setResolvedItems] = useState<PromptPackItem[]>(initialItems);
  const [serverUnlocked, setServerUnlocked] = useState<boolean>(!isPaid);
  const [isLoadingUnlock, setIsLoadingUnlock] = useState<boolean>(false);
  const [isCheckingOut, setIsCheckingOut] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<PackFilterKey>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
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

  const clientEntitled = isPackUnlocked(post.id, pricing, packSlug);
  const isUnlocked = !isPaid || serverUnlocked || clientEntitled;

  // Reset when switching between packs inside modal
  useEffect(() => {
    setResolvedItems(initialItems);
    setServerUnlocked(!isPaid);
    setActiveFilter('all');
    setCopiedId(null);
  }, [post.id, isPaid, initialItems]);

  const fetchUnlockedItems = useCallback(async () => {
    if (!isPaid) {
      setResolvedItems(initialItems.map((i) => ({ ...i, isLocked: false })));
      setServerUnlocked(true);
      return;
    }
    if (!userAccount?.isLoggedIn) return;

    setIsLoadingUnlock(true);
    try {
      const res = await fetch(`/api/packs/${encodeURIComponent(post.id)}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userAccount.email,
          userId: userAccount.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.unlocked && Array.isArray(data.packItems)) {
        setResolvedItems(
          [...data.packItems].sort((a: PromptPackItem, b: PromptPackItem) => (a.order ?? 0) - (b.order ?? 0))
        );
        setServerUnlocked(true);
      } else if (Array.isArray(data.packItems)) {
        setResolvedItems(data.packItems);
        setServerUnlocked(false);
      }
    } catch (err) {
      console.warn('Pack unlock fetch notice:', err);
    } finally {
      setIsLoadingUnlock(false);
    }
  }, [isPaid, initialItems, post.id, userAccount?.isLoggedIn, userAccount?.email, userAccount?.id]);

  // Automatically hydrate full unlocked prompts when a logged-in entitled user opens a paid pack
  useEffect(() => {
    if (!isPaid) return;
    if (!userAccount?.isLoggedIn) return;
    const hasMissingLockedText = initialItems.some((item) => !item.isFreePreview && !item.promptText);
    if (clientEntitled && hasMissingLockedText) {
      void fetchUnlockedItems();
    }
  }, [isPaid, clientEntitled, userAccount?.isLoggedIn, initialItems, fetchUnlockedItems]);

  const copyTextSafely = useCallback(
    async (text: string, id: string, title: string) => {
      if (!text) return;
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch {}
      if (!copied) {
        try {
          const textarea = document.createElement('textarea');
          textarea.value = text;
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
    [showToast]
  );

  const handleUnlockCheckout = useCallback(async () => {
    if (!isPaid || isCheckingOut) return;
    if (!userAccount || !userAccount.isLoggedIn) {
      openAuthModal('signin');
      showToast('Sign in first to unlock this Prompt Pack.');
      return;
    }

    setIsCheckingOut(true);
    try {
      await startRazorpayCheckout({
        amount: Math.max(100, Math.round(priceInr * 100)),
        currency: 'INR',
        name: 'Zeena Prompt Packs',
        description: `Unlock ${post.title}`,
        notes: {
          type: 'pack',
          packId: post.id,
          packSlug,
          userEmail: userAccount.email,
          userId: userAccount.id,
          item: post.title.slice(0, 80),
        },
        prefill: {
          name: userAccount.name,
          email: userAccount.email,
        },
        onSuccess: async (verifyData) => {
          addUnlockedPackId(verifyData.packId || post.id);
          setServerUnlocked(true);
          showToast(verifyData.message || 'Prompt Pack unlocked!');
          await fetchUnlockedItems();
          setIsCheckingOut(false);
        },
        onFailure: (err) => {
          showToast(err.message || 'Payment could not be completed.');
          setIsCheckingOut(false);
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

  const handlePrintSingleSheet = useCallback((id: string) => {
    setSinglePrintId(id);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        triggerIsolatedPrint();
      }, 80);
    }
  }, [triggerIsolatedPrint]);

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
      const filename = `${safeName || 'prompt-image'}.${ext}`;

      try {
        const res = await fetch(imageUrl);
        if (!res.ok) throw new Error('Fetch failed');
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        showToast(`Downloaded: ${title}`);
      } catch {
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(`Downloading: ${title}`);
      } finally {
        setDownloadingId(null);
      }
    },
    [downloadingId, showToast]
  );

  const freeCount = resolvedItems.filter((i) => !isPaid || Boolean(i.isFreePreview)).length;
  const lockedCount = resolvedItems.length - (isUnlocked ? resolvedItems.length : freeCount);
  const toolsList = useMemo(() => {
    const unique = new Set<string>();
    resolvedItems.forEach((i) => {
      if (i.tool && i.tool.trim()) unique.add(i.tool.trim());
    });
    if (unique.size === 0) return post.preferredAi || post.aiTool || 'ChatGPT & Gemini';
    return Array.from(unique).slice(0, 2).join(' & ');
  }, [resolvedItems, post.preferredAi, post.aiTool]);

  const availableTabs: Array<{ key: PackFilterKey; label: string; count: number }> = useMemo(() => {
    const tabs: Array<{ key: PackFilterKey; label: string; count: number }> = [
      { key: 'all', label: isDrawingPack ? 'All Sheets' : 'All Prompts', count: resolvedItems.length },
    ];
    if (isPaid && !isUnlocked && freeCount > 0 && freeCount < resolvedItems.length) {
      tabs.push({ key: 'free', label: 'Free Preview', count: freeCount });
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
  }, [resolvedItems, isPaid, isUnlocked, freeCount, isDrawingPack]);

  const visibleItems = useMemo(() => {
    switch (activeFilter) {
      case 'free':
        return resolvedItems.filter((i) => Boolean(i.isFreePreview));
      case 'all':
        return resolvedItems;
      default:
        return resolvedItems.filter((i) => i.group === activeFilter);
    }
  }, [activeFilter, resolvedItems]);

  const printItems = useMemo(
    () => (singlePrintId ? resolvedItems.filter((i) => i.id === singlePrintId) : resolvedItems),
    [singlePrintId, resolvedItems]
  );

  return (
    <div className="space-y-8">
      {/* Screen View */}
      <div className="print:hidden space-y-8">
        {/* Editorial Pack Header */}
        <section className="bg-white dark:bg-neutral-900 rounded-[28px] sm:rounded-[34px] border border-neutral-200/80 dark:border-neutral-800 shadow-sm p-6 sm:p-10">
          <div className="max-w-3xl space-y-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E60023]">
              <Layers className="w-3.5 h-3.5" />
              <span>{isPaid ? 'Curated Prompt Pack' : 'Free Prompt Pack'}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white leading-[1.15] [text-wrap:balance]">
              {post.title}
            </h1>

            <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-2xl">
              {post.articleContent?.trim() || post.seoDescription?.trim() || post.promptText}
            </p>

            {/* Clean inline metadata separated by middot (zero static badge clutter) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-neutral-500 dark:text-neutral-400 tabular-nums">
              <span>{resolvedItems.length} Prompts</span>
              <span aria-hidden="true">·</span>
              <span>
                {isPaid ? (isUnlocked ? 'All Unlocked' : `${freeCount} Free Preview`) : 'All Free'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{toolsList}</span>
              {allowPdfPrint && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Printable PDF</span>
                </>
              )}
            </div>

            {/* Action Bar */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {isPaid && !isUnlocked ? (
                <>
                  <button
                    type="button"
                    onClick={handleUnlockCheckout}
                    disabled={isCheckingOut || isLoadingUnlock}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#E60023] hover:bg-[#ad081b] text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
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
                          Unlock Full Pack — ₹{priceInr}
                          {originalPriceInr > priceInr ? (
                            <span className="ml-1.5 line-through text-white/70 font-normal">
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
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 font-medium text-sm transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Free PDF</span>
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
                      className="inline-flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-amber-500" />
                      <span>Included free with Pro Yearly</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  {allowPdfPrint && (
                    <button
                      type="button"
                      onClick={handlePrintPdf}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#E60023] hover:bg-[#ad081b] text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>
                        {isDrawingPack ? 'Print / Save A4 PDF Book' : 'Print / Save PDF'}
                      </span>
                    </button>
                  )}
                  {isPaid && isUnlocked && (
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="w-4 h-4" />
                      <span>Full pack unlocked{isLoadingUnlock ? ' · Syncing prompts...' : ''}</span>
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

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
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors tabular-nums cursor-pointer ${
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

        {/* Pack Prompt Cards Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {visibleItems.map((item, idx) => {
            const itemIsLocked = isPaid && !isUnlocked && !item.isFreePreview;
            const hasPrompt = Boolean(item.promptText && item.promptText.trim());
            const showPromptText = !itemIsLocked && hasPrompt;
            const isCopied = copiedId === item.id;
            const imgSrc = item.imageUrl ? getOptimizedImageUrl(item.imageUrl, 800) : '';

            return (
              <article
                key={item.id || `pack-item-${idx}`}
                className="bg-white dark:bg-neutral-900 rounded-[24px] border border-neutral-200/80 dark:border-neutral-800 overflow-hidden flex flex-col shadow-xs"
              >
                {/* Visual Frame */}
                <div
                  className={`relative aspect-[3/4] w-full overflow-hidden ${
                    isDrawingPack ? 'bg-white border-b border-neutral-200/70 p-2' : 'bg-neutral-100 dark:bg-neutral-800'
                  }`}
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={item.imageAlt || item.title}
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      referrerPolicy="no-referrer"
                      className={
                        isDrawingPack
                          ? 'w-full h-full object-contain bg-white'
                          : 'w-full h-full object-cover object-top'
                      }
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-400">
                      <Sparkles className="w-8 h-8 opacity-40" />
                    </div>
                  )}

                  {/* Subtle corner indicator */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-white text-[11px] font-medium tabular-nums">
                    <span>#{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {itemIsLocked ? 'Locked' : isPaid && item.isFreePreview ? 'Free Preview' : 'Free'}
                    </span>
                  </div>

                  {itemIsLocked && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 flex items-end justify-between">
                      <div className="flex items-center gap-2 text-white text-xs font-medium">
                        <Lock className="w-3.5 h-3.5 text-amber-300" />
                        <span>Unlock full pack to copy</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleUnlockCheckout}
                        className="px-3.5 py-1.5 rounded-full bg-[#E60023] hover:bg-[#ad081b] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        ₹{priceInr}
                      </button>
                    </div>
                  )}
                </div>

                {/* Card Copy & Prompt */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4">
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-neutral-900 dark:text-white leading-snug [text-wrap:balance]">
                      {item.title}
                    </h3>
                    {item.caption && (
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {item.caption}
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 pt-0.5">
                      <span>{item.tool || post.preferredAi || post.aiTool || 'Gemini & ChatGPT'}</span>
                      {item.aspectRatio && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.aspectRatio}</span>
                        </>
                      )}
                      {item.group && item.group !== 'all' && item.group !== 'general' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.group}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Prompt Text Area */}
                  <div className="mt-auto space-y-2.5">
                    {!itemIsLocked && item.imageUrl && isDrawingPack && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadImage(item.imageUrl, item.id, item.title)}
                          disabled={downloadingId === item.id}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {downloadingId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>Download</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintSingleSheet(item.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print A4</span>
                        </button>
                      </div>
                    )}
                    {showPromptText ? (
                      <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
                        <p className="text-xs sm:text-[13px] text-neutral-700 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap select-text">
                          {item.promptText}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyTextSafely(item.promptText, item.id, item.title)}
                          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                            isCopied
                              ? 'bg-emerald-600 text-white'
                              : 'bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Copied Prompt</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              <span>Copy Prompt</span>
                            </>
                          )}
                        </button>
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
                          onClick={handleUnlockCheckout}
                          disabled={isCheckingOut}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <Lock className="w-4 h-4" />
                          <span>Unlock Full Pack ({lockedCount} locked) — ₹{priceInr}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-4 text-xs text-neutral-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Loading your unlocked prompt...</span>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* How To Use Steps */}
        {Array.isArray(post.howToSteps) && post.howToSteps.length > 0 && (
          <section className="bg-white dark:bg-neutral-900 rounded-[24px] border border-neutral-200/80 dark:border-neutral-800 p-6 sm:p-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white tracking-tight">
              How to use this prompt pack
            </h2>
            <ol className="space-y-2.5 list-decimal list-inside text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {post.howToSteps.map((step, idx) => (
                <li key={`step-${idx}`}>{step}</li>
              ))}
            </ol>
          </section>
        )}

        {/* FAQs */}
        {Array.isArray(post.faqs) && post.faqs.length > 0 && (
          <section className="bg-white dark:bg-neutral-900 rounded-[24px] border border-neutral-200/80 dark:border-neutral-800 p-6 sm:p-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white tracking-tight">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {post.faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={`faq-${idx}`} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left text-sm sm:text-base font-semibold text-neutral-900 dark:text-white cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Related Links */}
        {Array.isArray(post.relatedLinks) && post.relatedLinks.length > 0 && (
          <section className="bg-white dark:bg-neutral-900 rounded-[24px] border border-neutral-200/80 dark:border-neutral-800 p-6 sm:p-8 space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white tracking-tight">
              Explore more guides
            </h2>
            <div className="flex flex-wrap gap-3">
              {post.relatedLinks.map((link, idx) => (
                <a
                  key={`rel-${idx}`}
                  href={link.href}
                  data-in-memory-link="true"
                  onClick={(e) => {
                    if (onOpenLink) onOpenLink(link.href, link.label, e);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200 transition-colors"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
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
                  const itemIsLocked = isPaid && !isUnlocked && !item.isFreePreview;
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
                    const itemIsLocked = isPaid && !isUnlocked && !item.isFreePreview;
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
