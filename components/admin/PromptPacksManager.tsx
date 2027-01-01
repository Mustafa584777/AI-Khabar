'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { PromptFaqItem, PromptPackItem, PromptPost } from '@/types/prompt';
import { isPackItemPremium, isPackPost } from '@/lib/pack-security';
import { slugify } from '@/lib/utils';
import {
  Package,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Save,
  Upload,
  Search,
  ExternalLink,
  ArrowLeft,
  Lock,
  Unlock,
  Crown,
  GitBranch,
  Loader2,
  GripVertical,
  ImagePlus,
  X,
  Star,
  Copy,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';

function createEmptyItem(order: number, isPaidPack = false): PromptPackItem {
  const isFree = !isPaidPack || order === 0;
  return {
    id: `pack-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    imageUrl: '',
    imageAlt: '',
    caption: '',
    tool: 'Gemini',
    group: 'all',
    aspectRatio: '3:4',
    promptText: '',
    isFreePreview: isFree,
    isPremium: false,
    isLocked: !isFree,
    order,
  };
}

function createEmptyPack(): PromptPost {
  const now = new Date().toISOString();
  const id = `pack-${Date.now()}`;
  return {
    id,
    title: '',
    slug: '',
    category: 'Editorial',
    aiTool: 'Gemini',
    preferredAi: 'Gemini',
    postType: 'pack',
    promptText: '',
    imageUrl: '',
    imageAlt: '',
    articleContent: '',
    tags: ['prompt pack'],
    status: 'draft',
    isNoIndex: false,
    isFeatured: false,
    isPremium: false,
    packPricing: {
      accessType: 'free',
      priceInr: 29,
      originalPriceInr: 99,
      includedInPro: true,
      allowPdfPrint: true,
    },
    packItems: [createEmptyItem(0, false)],
    howToSteps: [],
    faqs: [],
    relatedLinks: [],
    viewsCount: 0,
    copiesCount: 0,
    likesCount: 0,
    author: {
      name: 'zeenaprompt.com',
      avatar: '/logo.png',
      role: 'Author',
    },
    seo: {
      metaTitle: '',
      metaDescription: '',
    },
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
  };
}

function reorderList<T>(list: T[], fromIdx: number, toIdx: number): T[] {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

export const PromptPacksManager = ({ initialPackId }: { initialPackId?: string | null } = {}) => {
  const { posts, setPosts, savePost, deletePost, categories, showToast, markGitHubPushSynced, setEditingPostId } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPack, setEditingPack] = useState<PromptPost | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [imageDropItemId, setImageDropItemId] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const packs = useMemo(() => {
    const list = posts.filter((p) => p.status !== 'trash' && isPackPost(p));
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [posts, searchQuery]);

  const startCreate = () => {
    const fresh = createEmptyPack();
    setEditingPack(fresh);
    setTagsInput('prompt pack');
    setCollapsedIds({});
  };

  const startEdit = (pack: PromptPost) => {
    const isPaidPack = pack.packPricing?.accessType === 'paid';
    const sortedItems = Array.isArray(pack.packItems)
      ? [...pack.packItems]
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((item, idx) => ({
            ...item,
            isPremium: item.isPremium === true,
            isFreePreview: isPaidPack ? Boolean(item.isFreePreview) : item.isPremium !== true,
            order: idx,
          }))
      : [createEmptyItem(0, isPaidPack)];

    const clone: PromptPost = {
      ...pack,
      packItems: sortedItems,
      packPricing: {
        accessType: isPaidPack ? 'paid' : 'free',
        priceInr: pack.packPricing?.priceInr ?? 29,
        originalPriceInr: pack.packPricing?.originalPriceInr ?? 99,
        includedInPro: pack.packPricing?.includedInPro !== false,
        allowPdfPrint: pack.packPricing?.allowPdfPrint !== false,
      },
      faqs: Array.isArray(pack.faqs) ? pack.faqs.map((f) => ({ ...f })) : [],
      howToSteps: Array.isArray(pack.howToSteps) ? [...pack.howToSteps] : [],
    };
    setEditingPack(clone);
    setTagsInput((pack.tags || []).join(', '));
    // Collapse cards beyond the first 3 on large packs so editing & reordering feels snappy
    const initialCollapsed: Record<string, boolean> = {};
    if (sortedItems.length > 5) {
      sortedItems.forEach((it, idx) => {
        if (idx >= 2) initialCollapsed[it.id] = true;
      });
    }
    setCollapsedIds(initialCollapsed);
  };

  useEffect(() => {
    if (!initialPackId) return;
    if (editingPack?.id === initialPackId) return;
    const found = posts.find((p) => p.id === initialPackId && isPackPost(p));
    if (found) {
      startEdit(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPackId, posts.length]);

  const updateItem = (itemId: string, patch: Partial<PromptPackItem>) => {
    setEditingPack((prev) => {
      if (!prev) return prev;
      const items = (prev.packItems || []).map((item) => (item.id === itemId ? { ...item, ...patch } : item));
      return { ...prev, packItems: items };
    });
  };

  const toggleItemPremium = (item: PromptPackItem) => {
    if (!editingPack) return;
    const currentlyPremium = isPackItemPremium(item, editingPack);
    if (currentlyPremium) {
      updateItem(item.id, { isPremium: false, isFreePreview: true, isLocked: false });
      showToast(`"${item.title || 'Prompt'}" set to Free.`);
    } else {
      updateItem(item.id, { isPremium: true, isFreePreview: false, isLocked: true });
      showToast(`"${item.title || 'Prompt'}" marked as Premium (locked).`);
    }
  };

  const moveItem = (idx: number, direction: -1 | 1) => {
    setEditingPack((prev) => {
      if (!prev || !prev.packItems) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.packItems.length) return prev;
      const next = reorderList(prev.packItems, idx, target);
      return {
        ...prev,
        packItems: next.map((item, i) => ({ ...item, order: i })),
      };
    });
  };

  const handleReorderDrop = (targetIdx: number) => {
    if (draggedIdx === null || draggedIdx === targetIdx) {
      setDraggedIdx(null);
      setDragOverIdx(null);
      return;
    }
    setEditingPack((prev) => {
      if (!prev || !prev.packItems) return prev;
      const next = reorderList(prev.packItems, draggedIdx, targetIdx).map((item, i) => ({
        ...item,
        order: i,
      }));
      return { ...prev, packItems: next };
    });
    setDraggedIdx(null);
    setDragOverIdx(null);
    showToast('Card order updated! Remember to Save Pack.');
  };

  const duplicateItem = (idx: number) => {
    setEditingPack((prev) => {
      if (!prev || !prev.packItems) return prev;
      const source = prev.packItems[idx];
      if (!source) return prev;
      const clone: PromptPackItem = {
        ...source,
        id: `pack-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: source.title ? `${source.title} (Copy)` : '',
      };
      const next = [...prev.packItems];
      next.splice(idx + 1, 0, clone);
      return {
        ...prev,
        packItems: next.map((item, i) => ({ ...item, order: i })),
      };
    });
    showToast('Card duplicated!');
  };

  const removeItem = (itemId: string) => {
    setEditingPack((prev) => {
      if (!prev) return prev;
      const filtered = (prev.packItems || []).filter((item) => item.id !== itemId);
      const isPaidPack = prev.packPricing?.accessType === 'paid';
      return {
        ...prev,
        packItems: filtered.length > 0 ? filtered.map((it, i) => ({ ...it, order: i })) : [createEmptyItem(0, isPaidPack)],
      };
    });
  };

  const setAsPackCover = (url: string, alt?: string) => {
    if (!url.trim()) return;
    setEditingPack((prev) =>
      prev
        ? {
            ...prev,
            imageUrl: url.trim(),
            ...(alt?.trim() ? { imageAlt: alt.trim() } : {}),
          }
        : prev
    );
    showToast('Set as pack cover image!');
  };

  const uploadSingleFile = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || 'Upload failed');
    }
    return data.url as string;
  };

  const handleUploadImage = async (itemId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.');
      return;
    }
    setUploadingItemId(itemId);
    try {
      const url = await uploadSingleFile(file);
      updateItem(itemId, { imageUrl: url });
      showToast('Image uploaded! Save Pack to keep changes.');
    } catch (err: any) {
      showToast(err?.message || 'Could not upload image');
    } finally {
      setUploadingItemId(null);
    }
  };

  const handleBulkUploadImages = async (files: FileList) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      showToast('Please select at least one image file.');
      return;
    }
    setIsBulkUploading(true);
    try {
      const uploaded: PromptPackItem[] = [];
      for (const file of imageFiles) {
        const url = await uploadSingleFile(file);
        const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        uploaded.push({
          ...createEmptyItem(0, editingPack?.packPricing?.accessType === 'paid'),
          title: baseName ? baseName.charAt(0).toUpperCase() + baseName.slice(1) : '',
          imageUrl: url,
          imageAlt: baseName || '',
        });
      }
      setEditingPack((prev) => {
        if (!prev) return prev;
        const existing = (prev.packItems || []).filter(
          (i) => i.title.trim() || i.promptText.trim() || i.imageUrl.trim()
        );
        const merged = [...existing, ...uploaded].map((it, idx) => ({ ...it, order: idx }));
        return {
          ...prev,
          imageUrl: prev.imageUrl || merged[0]?.imageUrl || '',
          packItems: merged,
        };
      });
      showToast(`Added ${uploaded.length} new image card${uploaded.length === 1 ? '' : 's'}!`);
    } catch (err: any) {
      showToast(err?.message || 'Bulk upload failed');
    } finally {
      setIsBulkUploading(false);
    }
  };

  const jumpToCard = (itemId: string) => {
    setCollapsedIds((prev) => ({ ...prev, [itemId]: false }));
    setTimeout(() => {
      cardRefs.current[itemId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  const toggleCollapseCard = (itemId: string) => {
    setCollapsedIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const setAllCollapsed = (collapsed: boolean) => {
    if (!editingPack?.packItems) return;
    const next: Record<string, boolean> = {};
    editingPack.packItems.forEach((it) => {
      next[it.id] = collapsed;
    });
    setCollapsedIds(next);
  };

  const handleSave = async () => {
    if (!editingPack) return;
    if (!editingPack.title.trim()) {
      showToast('Please enter a pack title.');
      return;
    }
    const items = (editingPack.packItems || []).filter((i) => i.title.trim() || i.promptText.trim() || i.imageUrl.trim());
    if (items.length === 0) {
      showToast('Add at least one prompt card to this pack.');
      return;
    }

    setIsSaving(true);
    try {
      const resolvedSlug = editingPack.slug.trim() ? slugify(editingPack.slug) : slugify(editingPack.title);
      const leadImage = editingPack.imageUrl.trim() || items.find((i) => i.imageUrl)?.imageUrl || '';
      const leadAlt = editingPack.imageAlt?.trim() || items[0]?.imageAlt || editingPack.title.trim();
      const now = new Date().toISOString();
      const leadPrompt =
        editingPack.promptText?.trim() || editingPack.articleContent?.trim() || items[0]?.promptText || editingPack.title.trim();
      const isPaidPack = editingPack.packPricing?.accessType === 'paid';

      const normalizedItems: PromptPackItem[] = items.map((item, idx) => {
        const premiumFlag = item.isPremium === true;
        const locked = isPaidPack ? !item.isFreePreview || premiumFlag : premiumFlag;
        return {
          ...item,
          title: item.title.trim() || `Prompt ${idx + 1}`,
          imageAlt: item.imageAlt.trim() || item.title.trim() || editingPack.title.trim(),
          isPremium: premiumFlag,
          isFreePreview: !locked,
          isLocked: locked,
          order: idx,
        };
      });

      const savedPack: PromptPost = {
        ...editingPack,
        title: editingPack.title.trim(),
        slug: resolvedSlug,
        postType: 'pack',
        imageUrl: leadImage,
        imageAlt: leadAlt,
        promptText: leadPrompt,
        isPremium: isPaidPack || normalizedItems.some((i) => i.isPremium),
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        packItems: normalizedItems,
        faqs: (editingPack.faqs || []).filter((f) => f.question.trim() && f.answer.trim()),
        seo: {
          metaTitle: editingPack.seoTitle || editingPack.seo?.metaTitle || editingPack.title.trim(),
          metaDescription:
            editingPack.seoDescription || editingPack.seo?.metaDescription || editingPack.articleContent?.slice(0, 155) || '',
        },
        updatedAt: now,
        publishedAt: editingPack.status === 'published' ? editingPack.publishedAt || now : editingPack.publishedAt,
      };

      await savePost(savedPack);
      setEditingPack(savedPack);
      showToast(`Saved Prompt Pack "${savedPack.title}"! Push to GitHub to publish live.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePushGitHub = async () => {
    setIsPushing(true);
    try {
      const packUpdates = posts.filter((p) => isPackPost(p));
      if (editingPack && editingPack.title.trim()) {
        const idx = packUpdates.findIndex((p) => p.id === editingPack.id);
        if (idx >= 0) packUpdates[idx] = editingPack;
        else packUpdates.unshift(editingPack);
      }

      const res = await fetch('/api/admin/push-posts-github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postUpdates: packUpdates,
          message: `Update Prompt Packs (${packUpdates.length} pack${packUpdates.length === 1 ? '' : 's'})`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to push Prompt Packs to GitHub');
      }
      if (Array.isArray(data.posts) && data.posts.length > 0) {
        setPosts(data.posts);
      }
      markGitHubPushSynced();
      showToast(data.message || 'Prompt Packs pushed to GitHub!');
    } catch (err: any) {
      showToast(err?.message || 'GitHub push failed');
    } finally {
      setIsPushing(false);
    }
  };

  if (editingPack) {
    const isPaid = editingPack.packPricing?.accessType === 'paid';
    const items = editingPack.packItems || [];
    const premiumCount = items.filter((i) => isPackItemPremium(i, editingPack)).length;
    const freeCount = items.length - premiumCount;

    return (
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 bg-neutral-50/90 dark:bg-neutral-950/90 backdrop-blur-md py-2 -mx-2 px-2 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setEditingPack(null);
              setEditingPostId(null);
            }}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Prompt Packs</span>
          </button>

          <div className="flex items-center gap-2">
            {editingPack.slug && (
              <a
                href={`/${editingPack.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Pack</span>
            </button>
            <button
              type="button"
              onClick={handlePushGitHub}
              disabled={isPushing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
            >
              {isPushing ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitBranch className="w-4 h-4" />}
              <span>Push GitHub</span>
            </button>
          </div>
        </div>

        {/* Core Pack Settings */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">Pack Details &amp; Pricing</h2>
            <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums">
              <span className="px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                {items.length} Total
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                {freeCount} Free
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                <Crown className="w-3 h-3" />
                {premiumCount} Premium
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Pack Title</span>
              <input
                type="text"
                value={editingPack.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setEditingPack((prev) =>
                    prev
                      ? {
                          ...prev,
                          title,
                          slug: prev.slug ? prev.slug : slugify(title),
                        }
                      : prev
                  );
                }}
                placeholder="Happy New Year 2027 Gemini Prompt Pack"
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Single Canonical URL Slug</span>
              <input
                type="text"
                value={editingPack.slug}
                onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, slug: slugify(e.target.value) } : prev))}
                placeholder="new-year-2027-gemini-prompt-pack"
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Category</span>
              <select
                value={editingPack.category}
                onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, category: e.target.value } : prev))}
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
                {!categories.some((c) => c.name === editingPack.category) && (
                  <option value={editingPack.category}>{editingPack.category}</option>
                )}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Status</span>
              <select
                value={editingPack.status}
                onChange={(e) =>
                  setEditingPack((prev) => (prev ? { ...prev, status: e.target.value as PromptPost['status'] } : prev))
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Pack Access Mode</span>
              <select
                value={editingPack.packPricing?.accessType || 'free'}
                onChange={(e) =>
                  setEditingPack((prev) =>
                    prev
                      ? {
                          ...prev,
                          packPricing: {
                            ...prev.packPricing,
                            accessType: e.target.value === 'paid' ? 'paid' : 'free',
                          },
                        }
                      : prev
                  )
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              >
                <option value="free">Free Pack (pick individual Premium cards anytime)</option>
                <option value="paid">Paid Pack (one-time unlock ₹ price + Free Previews)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                Cover Image URL (or click star on any card)
              </span>
              <input
                type="text"
                value={editingPack.imageUrl}
                onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, imageUrl: e.target.value } : prev))}
                placeholder="/images/prompts/..."
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              />
            </label>
          </div>

          {isPaid && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Sale Price (₹ INR)</span>
                <input
                  type="number"
                  min={1}
                  value={editingPack.packPricing?.priceInr ?? 29}
                  onChange={(e) =>
                    setEditingPack((prev) =>
                      prev
                        ? {
                            ...prev,
                            packPricing: {
                              accessType: 'paid',
                              ...prev.packPricing,
                              priceInr: Math.max(1, Number(e.target.value) || 0),
                            },
                          }
                        : prev
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Original MRP (₹ INR)</span>
                <input
                  type="number"
                  min={0}
                  value={editingPack.packPricing?.originalPriceInr ?? 99}
                  onChange={(e) =>
                    setEditingPack((prev) =>
                      prev
                        ? {
                            ...prev,
                            packPricing: {
                              accessType: 'paid',
                              ...prev.packPricing,
                              originalPriceInr: Math.max(0, Number(e.target.value) || 0),
                            },
                          }
                        : prev
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
                />
              </label>

              <div className="flex flex-col justify-center gap-2 pt-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPack.packPricing?.includedInPro !== false}
                    onChange={(e) =>
                      setEditingPack((prev) =>
                        prev
                          ? {
                              ...prev,
                              packPricing: {
                                accessType: 'paid',
                                ...prev.packPricing,
                                includedInPro: e.target.checked,
                              },
                            }
                          : prev
                      )
                    }
                  />
                  <span>Included free with Pro Yearly</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editingPack.packPricing?.allowPdfPrint !== false}
                onChange={(e) =>
                  setEditingPack((prev) =>
                    prev
                      ? {
                          ...prev,
                          packPricing: {
                            accessType: prev.packPricing?.accessType || 'free',
                            ...prev.packPricing,
                            allowPdfPrint: e.target.checked,
                          },
                        }
                      : prev
                  )
                }
              />
              <span>Allow Printable PDF View</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editingPack.isNoIndex)}
                onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, isNoIndex: e.target.checked } : prev))}
              />
              <span>Set pack URL noindex</span>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Pack Description / Intro</span>
            <textarea
              rows={3}
              value={editingPack.articleContent}
              onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, articleContent: e.target.value } : prev))}
              placeholder="Explain what this pack includes and target semantic keywords naturally..."
              className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">SEO Title</span>
              <input
                type="text"
                value={editingPack.seoTitle || ''}
                onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, seoTitle: e.target.value } : prev))}
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Tags (comma separated)</span>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">SEO Meta Description</span>
            <input
              type="text"
              value={editingPack.seoDescription || ''}
              onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, seoDescription: e.target.value } : prev))}
              className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
            />
          </label>
        </div>

        {/* Visual Drag-to-Reorder Grid Strip */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white">
                Drag &amp; Drop Image Order ({items.length})
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Drag any thumbnail to rearrange order. Click a thumbnail to jump to its prompt editor.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-xs font-semibold cursor-pointer">
              {isBulkUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
              <span>{isBulkUploading ? 'Uploading...' : 'Add Multiple Images'}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={isBulkUploading}
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void handleBulkUploadImages(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2.5">
            {items.map((item, idx) => {
              const itemIsPremium = isPackItemPremium(item, editingPack);
              const isCover = Boolean(item.imageUrl && item.imageUrl === editingPack.imageUrl);
              const isOver = dragOverIdx === idx && draggedIdx !== null && draggedIdx !== idx;
              return (
                <div
                  key={`strip-${item.id}`}
                  draggable
                  onDragStart={(e) => {
                    setDraggedIdx(idx);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(idx));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverIdx !== idx) setDragOverIdx(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIdx === idx) setDragOverIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleReorderDrop(idx);
                  }}
                  onDragEnd={() => {
                    setDraggedIdx(null);
                    setDragOverIdx(null);
                  }}
                  onClick={() => jumpToCard(item.id)}
                  className={`group relative aspect-[3/4] rounded-xl overflow-hidden border-2 cursor-grab active:cursor-grabbing transition-all select-none ${
                    isOver
                      ? 'border-[#E60023] ring-2 ring-[#E60023]/40 scale-[1.03]'
                      : draggedIdx === idx
                        ? 'border-blue-500 opacity-50'
                        : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                  }`}
                  title={`#${idx + 1}: ${item.title || 'Untitled'} — drag to reorder`}
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.imageAlt || item.title || `Card ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                  )}

                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold tabular-nums">
                    #{idx + 1}
                  </span>

                  {itemIsPremium && (
                    <span
                      className="absolute top-1 right-1 p-1 rounded-md bg-amber-500 text-white shadow"
                      title="Premium / Locked"
                    >
                      <Crown className="w-2.5 h-2.5" />
                    </span>
                  )}

                  {isCover && (
                    <span className="absolute top-7 left-1 px-1.5 py-0.5 rounded-md bg-[#E60023] text-white text-[9px] font-bold shadow">
                      Cover
                    </span>
                  )}

                  <div className="absolute bottom-1 inset-x-1 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-0.5 bg-black/75 rounded-md p-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveItem(idx, -1);
                        }}
                        disabled={idx === 0}
                        title="Move earlier"
                        aria-label="Move earlier"
                        className="p-0.5 text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveItem(idx, 1);
                        }}
                        disabled={idx === items.length - 1}
                        title="Move later"
                        aria-label="Move later"
                        className="p-0.5 text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeItem(item.id);
                      }}
                      title="Remove card"
                      aria-label="Remove card"
                      className="p-1 rounded-md bg-black/75 hover:bg-red-600 text-white cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detailed Pack Cards Builder */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">
              Pack Prompt Cards ({items.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAllCollapsed(true)}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                Collapse All
              </button>
              <button
                type="button"
                onClick={() => setAllCollapsed(false)}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={() => {
                  const newCard = createEmptyItem(items.length, isPaid);
                  setEditingPack((prev) =>
                    prev
                      ? {
                          ...prev,
                          packItems: [...(prev.packItems || []), newCard],
                        }
                      : prev
                  );
                  setCollapsedIds((prev) => ({ ...prev, [newCard.id]: false }));
                  setTimeout(() => {
                    cardRefs.current[newCard.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 50);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Card</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => {
              const itemIsPremium = isPackItemPremium(item, editingPack);
              const isCover = Boolean(item.imageUrl && item.imageUrl === editingPack.imageUrl);
              const isCollapsed = Boolean(collapsedIds[item.id]);
              const isOver = dragOverIdx === idx && draggedIdx !== null && draggedIdx !== idx;
              const isImgDragOver = imageDropItemId === item.id;

              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[item.id] = el;
                  }}
                  draggable
                  onDragStart={(e) => {
                    setDraggedIdx(idx);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(idx));
                  }}
                  onDragOver={(e) => {
                    if (e.dataTransfer.types.includes('Files')) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverIdx !== idx) setDragOverIdx(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIdx === idx) setDragOverIdx(null);
                  }}
                  onDrop={(e) => {
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) return;
                    e.preventDefault();
                    handleReorderDrop(idx);
                  }}
                  onDragEnd={() => {
                    setDraggedIdx(null);
                    setDragOverIdx(null);
                  }}
                  className={`rounded-2xl border transition-all bg-neutral-50 dark:bg-neutral-950 p-4 space-y-3 ${
                    isOver
                      ? 'border-[#E60023] ring-2 ring-[#E60023]/30'
                      : draggedIdx === idx
                        ? 'border-blue-500 opacity-60'
                        : itemIsPremium
                          ? 'border-amber-300 dark:border-amber-800/80'
                          : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  {/* Card Header Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-grab active:cursor-grabbing shrink-0"
                        title="Drag to reorder card"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>

                      {item.imageUrl && isCollapsed && (
                        <img
                          src={item.imageUrl}
                          alt={item.imageAlt || item.title}
                          referrerPolicy="no-referrer"
                          className="w-9 h-12 rounded-lg object-cover object-top border border-neutral-200 dark:border-neutral-700 shrink-0"
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100 shrink-0">
                            Card #{idx + 1}
                          </span>
                          {item.title && (
                            <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate max-w-[240px]">
                              {item.title}
                            </span>
                          )}

                          {/* 1-Click Free / Premium toggle (Works on BOTH Free Packs AND Paid Packs!) */}
                          <button
                            type="button"
                            onClick={() => toggleItemPremium(item)}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                              itemIsPremium
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            }`}
                            title={itemIsPremium ? 'Click to make this prompt Free' : 'Click to make this prompt Premium'}
                          >
                            {itemIsPremium ? <Crown className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            <span>{itemIsPremium ? 'Premium' : 'Free'}</span>
                          </button>

                          {isCover && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/60 text-[#E60023] text-[10px] font-bold">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              Cover
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                        title="Move up"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === items.length - 1}
                        className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                        title="Move down"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateItem(idx)}
                        className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                        title="Duplicate card"
                        aria-label="Duplicate card"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCollapseCard(item.id)}
                        className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                        title={isCollapsed ? 'Expand card' : 'Collapse card'}
                        aria-label={isCollapsed ? 'Expand card' : 'Collapse card'}
                      >
                        {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                        title="Remove card"
                        aria-label="Remove card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Card Expanded Editor Body */}
                  {!isCollapsed && (
                    <div className="flex flex-col sm:flex-row gap-4 pt-2 border-t border-neutral-200/70 dark:border-neutral-800/70">
                      {/* Left: Visual Image Dropzone (Add / Replace / Remove / Set Cover) */}
                      <div className="sm:w-40 shrink-0 space-y-2">
                        <div
                          onDragOver={(e) => {
                            if (e.dataTransfer.types.includes('Files')) {
                              e.preventDefault();
                              e.stopPropagation();
                              setImageDropItemId(item.id);
                            }
                          }}
                          onDragLeave={(e) => {
                            e.stopPropagation();
                            if (imageDropItemId === item.id) setImageDropItemId(null);
                          }}
                          onDrop={(e) => {
                            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                              e.preventDefault();
                              e.stopPropagation();
                              setImageDropItemId(null);
                              const file = e.dataTransfer.files[0];
                              if (file) void handleUploadImage(item.id, file);
                            }
                          }}
                          className={`relative aspect-[3/4] w-full rounded-xl overflow-hidden border-2 border-dashed flex items-center justify-center bg-white dark:bg-neutral-900 transition-colors ${
                            isImgDragOver
                              ? 'border-[#E60023] bg-red-50 dark:bg-red-950/30'
                              : 'border-neutral-300 dark:border-neutral-700'
                          }`}
                        >
                          {uploadingItemId === item.id ? (
                            <Loader2 className="w-6 h-6 text-[#E60023] animate-spin" />
                          ) : item.imageUrl ? (
                            <>
                              <img
                                src={item.imageUrl}
                                alt={item.imageAlt || item.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover object-top"
                              />
                              <button
                                type="button"
                                onClick={() => updateItem(item.id, { imageUrl: '' })}
                                title="Remove image"
                                aria-label="Remove image"
                                className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 hover:bg-red-600 text-white shadow cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <div className="text-center p-2 space-y-1 text-neutral-400">
                              <ImagePlus className="w-6 h-6 mx-auto" />
                              <p className="text-[10px] leading-tight">Drop image or click Upload</p>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[11px] font-semibold text-neutral-800 dark:text-neutral-100 cursor-pointer">
                            {item.imageUrl ? <RefreshCw className="w-3 h-3" /> : <Upload className="w-3 h-3" />}
                            <span>{item.imageUrl ? 'Replace Image' : 'Upload Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleUploadImage(item.id, file);
                                e.target.value = '';
                              }}
                            />
                          </label>

                          {item.imageUrl && !isCover && (
                            <button
                              type="button"
                              onClick={() => setAsPackCover(item.imageUrl, item.imageAlt || item.title)}
                              className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 hover:border-[#E60023] text-[10px] font-semibold text-neutral-700 dark:text-neutral-300 cursor-pointer"
                            >
                              <Star className="w-3 h-3 text-amber-500" />
                              <span>Set as Cover</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Right: Fields */}
                      <div className="flex-1 min-w-0 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => updateItem(item.id, { title: e.target.value })}
                            placeholder="Card Title (e.g. Dal Lake Shikara Pheran Couple)"
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={item.imageAlt}
                            onChange={(e) => updateItem(item.id, { imageAlt: e.target.value })}
                            placeholder="Descriptive SEO Image Alt Text"
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.imageUrl}
                            onChange={(e) => updateItem(item.id, { imageUrl: e.target.value })}
                            placeholder="Image URL (/images/prompts/... or https://...)"
                            className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                          />
                          {item.imageUrl && (
                            <button
                              type="button"
                              onClick={() => updateItem(item.id, { imageUrl: '' })}
                              className="px-2.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 text-[11px] font-semibold cursor-pointer shrink-0"
                            >
                              Clear
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={item.tool || ''}
                            onChange={(e) => updateItem(item.id, { tool: e.target.value })}
                            placeholder="Tool (Gemini · ChatGPT)"
                            className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                          />
                          <select
                            value={item.group || 'all'}
                            onChange={(e) => updateItem(item.id, { group: e.target.value as PromptPackItem['group'] })}
                            className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                          >
                            <option value="all">All</option>
                            <option value="boys">Boys</option>
                            <option value="girls">Girls</option>
                            <option value="couple">Couple</option>
                            <option value="general">General</option>
                          </select>
                          <input
                            type="text"
                            value={item.aspectRatio || '3:4'}
                            onChange={(e) => updateItem(item.id, { aspectRatio: e.target.value })}
                            placeholder="Aspect Ratio (3:4)"
                            className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                          />
                        </div>

                        <input
                          type="text"
                          value={item.caption || ''}
                          onChange={(e) => updateItem(item.id, { caption: e.target.value })}
                          placeholder="Short caption under the title (optional)"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                        />

                        <div className="space-y-1">
                          <textarea
                            rows={4}
                            value={item.promptText}
                            onChange={(e) => updateItem(item.id, { promptText: e.target.value })}
                            placeholder="Full copy-paste prompt text for this card..."
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white font-mono"
                          />
                          <div className="flex items-center justify-between text-[10px] text-neutral-500">
                            <span className="tabular-nums">{(item.promptText || '').length} chars</span>
                            {itemIsPremium && (
                              <span className="text-amber-600 dark:text-amber-400 font-semibold inline-flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" />
                                Hidden from public HTML until user unlocks Pro / Pack
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* FAQ Builder */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">
              Pack FAQs ({editingPack.faqs?.length || 0})
            </h2>
            <button
              type="button"
              onClick={() =>
                setEditingPack((prev) =>
                  prev
                    ? {
                        ...prev,
                        faqs: [...(prev.faqs || []), { question: '', answer: '' } as PromptFaqItem],
                      }
                    : prev
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add FAQ</span>
            </button>
          </div>
          {(editingPack.faqs || []).map((faq, idx) => (
            <div
              key={`edit-faq-${idx}`}
              className="flex flex-col gap-2 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) =>
                    setEditingPack((prev) => {
                      if (!prev) return prev;
                      const next = [...(prev.faqs || [])];
                      next[idx] = { ...next[idx], question: e.target.value };
                      return { ...prev, faqs: next };
                    })
                  }
                  placeholder="Question"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setEditingPack((prev) =>
                      prev ? { ...prev, faqs: (prev.faqs || []).filter((_, i) => i !== idx) } : prev
                    )
                  }
                  className="p-1.5 text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) =>
                  setEditingPack((prev) => {
                    if (!prev) return prev;
                    const next = [...(prev.faqs || [])];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    return { ...prev, faqs: next };
                  })
                }
                placeholder="Answer"
                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-[#E60023]" />
            <span>Prompt Packs</span>
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Add, replace, remove, and drag-reorder images — plus mark any individual prompt card Free or Premium.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePushGitHub}
            disabled={isPushing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            {isPushing ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitBranch className="w-4 h-4" />}
            <span>Push GitHub</span>
          </button>
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Pack</span>
          </button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search prompt packs..."
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
        />
      </div>

      {packs.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-10 text-center space-y-3">
          <Package className="w-8 h-8 text-neutral-400 mx-auto" />
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">No Prompt Packs found</p>
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E60023] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create your first Prompt Pack</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {packs.map((pack) => {
            const isPaid = pack.packPricing?.accessType === 'paid';
            const itemCount = pack.packItems?.length || 0;
            const premiumCount = (pack.packItems || []).filter((i) => isPackItemPremium(i, pack)).length;
            const freeCount = itemCount - premiumCount;
            return (
              <div
                key={pack.id}
                className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 flex gap-4 items-start"
              >
                {pack.imageUrl ? (
                  <img
                    src={pack.imageUrl}
                    alt={pack.imageAlt || pack.title}
                    className="w-20 h-24 rounded-xl object-cover object-top shrink-0 border border-neutral-200 dark:border-neutral-800"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-20 h-24 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center shrink-0">
                    <Package className="w-6 h-6 text-neutral-400" />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white line-clamp-2">{pack.title}</h3>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                        isPaid
                          ? 'bg-red-50 dark:bg-red-950/60 text-[#E60023]'
                          : premiumCount > 0
                            ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {isPaid ? `₹${pack.packPricing?.priceInr || 0}` : premiumCount > 0 ? 'Mixed' : 'Free'}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">/{pack.slug}</p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {itemCount} prompts · {freeCount} free
                    {premiumCount > 0 ? ` · ${premiumCount} premium` : ''} · {pack.status}
                  </p>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => startEdit(pack)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <a
                      href={`/${pack.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-200"
                    >
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        await deletePost(pack.id);
                        showToast(`Moved "${pack.title}" to trash.`);
                      }}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 ml-auto cursor-pointer"
                      aria-label="Delete pack"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
