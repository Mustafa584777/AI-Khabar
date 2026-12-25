'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { PromptFaqItem, PromptPackItem, PromptPost } from '@/types/prompt';
import { isPackPost } from '@/lib/pack-security';
import { slugify } from '@/lib/utils';
import {
  Package,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Upload,
  Search,
  ExternalLink,
  ArrowLeft,
  Lock,
  Unlock,
  GitBranch,
  Loader2,
} from 'lucide-react';

function createEmptyItem(order: number): PromptPackItem {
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
    isFreePreview: order === 0,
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
    packItems: [createEmptyItem(0)],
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

export const PromptPacksManager = () => {
  const { posts, setPosts, savePost, deletePost, categories, showToast, markGitHubPushSynced } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPack, setEditingPack] = useState<PromptPost | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);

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
  };

  const startEdit = (pack: PromptPost) => {
    const clone: PromptPost = {
      ...pack,
      packItems: Array.isArray(pack.packItems)
        ? [...pack.packItems].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((item, idx) => ({ ...item, order: idx }))
        : [createEmptyItem(0)],
      packPricing: {
        accessType: pack.packPricing?.accessType === 'paid' ? 'paid' : 'free',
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
  };

  const updateItem = (itemId: string, patch: Partial<PromptPackItem>) => {
    setEditingPack((prev) => {
      if (!prev) return prev;
      const items = (prev.packItems || []).map((item) => (item.id === itemId ? { ...item, ...patch } : item));
      return { ...prev, packItems: items };
    });
  };

  const moveItem = (idx: number, direction: -1 | 1) => {
    setEditingPack((prev) => {
      if (!prev || !prev.packItems) return prev;
      const next = [...prev.packItems];
      const target = idx + direction;
      if (target < 0 || target >= next.length) return prev;
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return {
        ...prev,
        packItems: next.map((item, i) => ({ ...item, order: i })),
      };
    });
  };

  const removeItem = (itemId: string) => {
    setEditingPack((prev) => {
      if (!prev) return prev;
      const filtered = (prev.packItems || []).filter((item) => item.id !== itemId);
      return {
        ...prev,
        packItems: filtered.length > 0 ? filtered.map((it, i) => ({ ...it, order: i })) : [createEmptyItem(0)],
      };
    });
  };

  const handleUploadImage = async (itemId: string, file: File) => {
    setUploadingItemId(itemId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || 'Upload failed');
      }
      updateItem(itemId, { imageUrl: data.url });
      showToast('Pack image uploaded!');
    } catch (err: any) {
      showToast(err?.message || 'Could not upload image');
    } finally {
      setUploadingItemId(null);
    }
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
      const leadPrompt = editingPack.promptText?.trim() || editingPack.articleContent?.trim() || items[0]?.promptText || editingPack.title.trim();

      const savedPack: PromptPost = {
        ...editingPack,
        title: editingPack.title.trim(),
        slug: resolvedSlug,
        postType: 'pack',
        imageUrl: leadImage,
        imageAlt: leadAlt,
        promptText: leadPrompt,
        isPremium: editingPack.packPricing?.accessType === 'paid',
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        packItems: items.map((item, idx) => ({
          ...item,
          title: item.title.trim() || `Prompt ${idx + 1}`,
          imageAlt: item.imageAlt.trim() || item.title.trim() || editingPack.title.trim(),
          order: idx,
        })),
        faqs: (editingPack.faqs || []).filter((f) => f.question.trim() && f.answer.trim()),
        seo: {
          metaTitle: editingPack.seoTitle || editingPack.seo?.metaTitle || editingPack.title.trim(),
          metaDescription: editingPack.seoDescription || editingPack.seo?.metaDescription || editingPack.articleContent?.slice(0, 155) || '',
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
    return (
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setEditingPack(null)}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Prompt Packs</span>
          </button>

          <div className="flex items-center gap-2">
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
          <h2 className="text-base font-bold text-neutral-900 dark:text-white">Pack Details &amp; Pricing</h2>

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
                placeholder="Study Motivation Photo Prompts Pack"
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Single Canonical URL Slug</span>
              <input
                type="text"
                value={editingPack.slug}
                onChange={(e) => setEditingPack((prev) => (prev ? { ...prev, slug: slugify(e.target.value) } : prev))}
                placeholder="study-motivation-photo-prompts-pack"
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
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Access Type</span>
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
                <option value="free">Free Pack (All unlocked)</option>
                <option value="paid">Paid Pack (Free previews + locked paid)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Cover Image URL (defaults to #1 item)</span>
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

        {/* Pack Cards Builder */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">
              Pack Prompt Cards ({editingPack.packItems?.length || 0})
            </h2>
            <button
              type="button"
              onClick={() =>
                setEditingPack((prev) =>
                  prev
                    ? {
                        ...prev,
                        packItems: [...(prev.packItems || []), createEmptyItem(prev.packItems?.length || 0)],
                      }
                    : prev
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Card</span>
            </button>
          </div>

          <div className="space-y-4">
            {(editingPack.packItems || []).map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-200">
                    <span>Card #{idx + 1}</span>
                    {isPaid && (
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { isFreePreview: !item.isFreePreview })}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          item.isFreePreview
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {item.isFreePreview ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{item.isFreePreview ? 'Free Preview' : 'Locked Paid'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === (editingPack.packItems?.length || 1) - 1}
                      className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                      aria-label="Remove card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateItem(item.id, { title: e.target.value })}
                    placeholder="Card Title (e.g. Study Motivation Pic for Girl)"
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

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={item.imageUrl}
                    onChange={(e) => updateItem(item.id, { imageUrl: e.target.value })}
                    placeholder="Image URL (/images/prompts/... or https://...)"
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-xs font-semibold cursor-pointer">
                    {uploadingItemId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadImage(item.id, file);
                      }}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={item.tool || ''}
                    onChange={(e) => updateItem(item.id, { tool: e.target.value })}
                    placeholder="Tool (Gemini / ChatGPT)"
                    className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white"
                  />
                  <select
                    value={item.group || 'all'}
                    onChange={(e) =>
                      updateItem(item.id, { group: e.target.value as PromptPackItem['group'] })
                    }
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

                <textarea
                  rows={4}
                  value={item.promptText}
                  onChange={(e) => updateItem(item.id, { promptText: e.target.value })}
                  placeholder="Full copy-paste prompt text for this card..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white font-mono"
                />
              </div>
            ))}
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
            <div key={`edit-faq-${idx}`} className="flex flex-col gap-2 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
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
            Bundle related prompts under one canonical URL with free previews, locked paid items, and printable PDF sheets.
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
            const freeCount = (pack.packItems || []).filter((i) => !isPaid || i.isFreePreview).length;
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
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white line-clamp-2">
                      {pack.title}
                    </h3>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                      {isPaid ? `₹${pack.packPricing?.priceInr || 0}` : 'Free'}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">/{pack.slug}</p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {itemCount} prompts · {freeCount} free · {pack.status}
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
