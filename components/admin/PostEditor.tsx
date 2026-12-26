'use client';
/* eslint-disable react-hooks/set-state-in-effect */

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { PromptPost, Category, AffiliateProduct, PreferredGender } from '@/types/prompt';
import {
  Save,
  Globe,
  Sparkles,
  Image as ImageIcon,
  CheckCircle2,
  ArrowLeft,
  Wand2,
  FileText,
  Search,
  RefreshCw,
  Upload,
  Link as LinkIcon,
  FileUp,
  RotateCcw,
  Loader2,
  Tag,
  Plus,
  X,
  Check,
  Crown,
  Bell,
  Layers,
  Trash2,
  ShoppingBag,
  Copy,
  Video,
} from 'lucide-react';
import { MaleIcon, FemaleIcon } from '@/components/ui/GenderIcons';
import Image from 'next/image';
import { cleanTagsArray, canonicalizeTag, slugify, getOptimizedVideoUrl, resolveUniquePromptSlug } from '@/lib/utils';
import { isVideoPrompt } from '@/lib/post-visibility';
import { inferPreferredGenders, normalizePreferredGenders } from '@/lib/gender-utils';
import { SendPushNotificationModal } from './SendPushNotificationModal';

const generateImageFileNameFromTitle = (titleText: string, currentFileName?: string): string => {
  const fallback = 'photo-prompt.webp';
  if (!titleText || !titleText.trim()) {
    if (currentFileName) {
      const base = currentFileName.replace(/\.[^/.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      return `${base || 'photo-prompt'}.webp`;
    }
    return fallback;
  }
  const cleanSlug = titleText
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

  return `${cleanSlug || 'photo-prompt'}.webp`;
};

const generateVideoFileNameFromTitle = (titleText: string, currentFileNameOrUrl?: string): string => {
  const extMatch = (currentFileNameOrUrl || '').toLowerCase().match(/\.(mp4|webm|mov|m4v|ogv)(?:[?#].*)?$/);
  const ext = extMatch ? extMatch[1] : 'mp4';
  if (!titleText || !titleText.trim()) {
    if (currentFileNameOrUrl) {
      const cleanName = currentFileNameOrUrl.split('/').pop()?.split('?')[0] || '';
      const base = cleanName.replace(/\.[^/.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      return `${base || 'video-prompt'}.${ext}`;
    }
    return `video-prompt.${ext}`;
  }
  const cleanSlug = titleText
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

  return `${cleanSlug || 'video-prompt'}.${ext}`;
};

const detectCategoryFromText = (text: string): string => {
  const t = (text || '').toLowerCase();
  if (t.includes('cyber') || t.includes('sci-fi') || t.includes('robot') || t.includes('future') || t.includes('mecha')) return 'Sci-Fi & Cyberpunk';
  if (t.includes('anime') || t.includes('manga') || t.includes('ghibli') || t.includes('chibi') || t.includes('otaku')) return 'Anime & Manga';
  if (t.includes('car') || t.includes('vehicle') || t.includes('supercar') || t.includes('auto') || t.includes('bike')) return 'Vehicles & Automotive';
  if (t.includes('architecture') || t.includes('interior') || t.includes('room') || t.includes('villa') || t.includes('building')) return 'Architecture & Interiors';
  if (t.includes('nature') || t.includes('animal') || t.includes('landscape') || t.includes('forest') || t.includes('ocean') || t.includes('wildlife')) return 'Landscapes & Nature';
  if (t.includes('logo') || t.includes('vector') || t.includes('icon') || t.includes('branding') || t.includes('sticker')) return 'Logos & Graphic Design';
  if (t.includes('3d') || t.includes('render') || t.includes('blender') || t.includes('cgi') || t.includes('unreal') || t.includes('isometric')) return '3D Art & CGI';
  if (t.includes('fantasy') || t.includes('dragon') || t.includes('magic') || t.includes('myth') || t.includes('fairy')) return 'Fantasy & Mythological';
  if (t.includes('vintage') || t.includes('35mm') || t.includes('retro') || t.includes('analog') || t.includes('film')) return 'Photography & Vintage';
  if (t.includes('fashion') || t.includes('outfit') || t.includes('streetwear') || t.includes('dress') || t.includes('runway')) return 'Fashion & Apparel';
  return 'Photorealistic & Portraits';
};

export const PostEditor = ({ mediaType }: { mediaType?: 'image' | 'video' }) => {
  const {
    posts,
    savePost,
    categories,
    saveCategory,
    editingPostId,
    setEditingPostId,
    setAdminSubView,
    setCurrentView,
    setSelectedPost,
    showToast,
  } = useApp();

  const isEditing = Boolean(editingPostId);
  const existingPost = editingPostId ? posts.find((p) => p.id === editingPostId) : null;
  const isVideoMode = mediaType === 'video' || Boolean(existingPost && isVideoPrompt(existingPost));
  const listSubView = isVideoMode ? 'video-posts' : 'posts';

  // Form State
  const [title, setTitle] = useState(() => existingPost?.title || '');
  const [slug, setSlug] = useState(() => existingPost?.slug || '');
  const [category, setCategory] = useState(
    () => existingPost?.category || (existingPost?.title ? detectCategoryFromText(existingPost.title) : (categories[0]?.name || 'Photorealistic & Portraits'))
  );
  const [promptText, setPromptText] = useState(() => existingPost?.promptText || '');
  const [imageUrl, setImageUrl] = useState(
    () => existingPost?.imageUrl || ''
  );
  const [localImageBase64, setLocalImageBase64] = useState<string>('');
  const [imageAlt, setImageAlt] = useState(
    () => existingPost?.imageAlt || (existingPost?.title || '')
  );
  const [imageFileName, setImageFileName] = useState(
    () => existingPost?.imageFileName || (existingPost?.title ? generateImageFileNameFromTitle(existingPost.title) : '')
  );
  const [capturedWidth, setCapturedWidth] = useState<number | undefined>(() => existingPost?.imageWidth);
  const [capturedHeight, setCapturedHeight] = useState<number | undefined>(() => existingPost?.imageHeight);
  const [videoUrl, setVideoUrl] = useState(() => existingPost?.videoUrl || '');
  const [videoFileName, setVideoFileName] = useState(
    () =>
      existingPost?.videoFileName ||
      (existingPost?.title && isVideoPrompt(existingPost)
        ? generateVideoFileNameFromTitle(existingPost.title, existingPost.videoUrl)
        : '')
  );
  const [videoSourceTab, setVideoSourceTab] = useState<'upload' | 'url'>('upload');
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [uploadedVideoInfo, setUploadedVideoInfo] = useState<{ name: string; size: string } | null>(null);
  const videoFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [additionalImages, setAdditionalImages] = useState<string[]>(
    () => Array.isArray(existingPost?.additionalImages) ? existingPost.additionalImages : []
  );
  const additionalFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isUploadingAdditional, setIsUploadingAdditional] = useState(false);
  const [imageSourceTab, setImageSourceTab] = useState<'upload' | 'url'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileInfo, setUploadedFileInfo] = useState<{ name: string; size: string } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Track the ID of the post currently loaded in the editor
  // This ensures background polling/syncFromRemote does not clobber user's active edits or staged images
  const loadedPostIdRef = React.useRef<string | null>(existingPost ? existingPost.id : null);

  const [status, setStatus] = useState<'published' | 'draft'>(
    () => (existingPost?.status === 'draft' ? 'draft' : 'published')
  );
  const [isPremium, setIsPremium] = useState<boolean>(
    () => Boolean(existingPost?.isPremium || existingPost?.parameters?.isPremium)
  );
  const [isNoIndex, setIsNoIndex] = useState<boolean>(
    () => Boolean(existingPost?.isNoIndex)
  );
  const [affiliateProducts, setAffiliateProducts] = useState<AffiliateProduct[]>(
    () => Array.isArray(existingPost?.affiliateProducts) ? existingPost.affiliateProducts : []
  );
  const [preferredAi, setPreferredAi] = useState<'ChatGPT' | 'Gemini' | 'Google Flow' | ''>(
    () => (existingPost?.preferredAi === 'ChatGPT' || existingPost?.preferredAi === 'Gemini' || existingPost?.preferredAi === 'Google Flow') ? existingPost.preferredAi : ''
  );
  const [preferredGender, setPreferredGender] = useState<PreferredGender[]>(() => {
    if (Array.isArray(existingPost?.preferredGender)) {
      return normalizePreferredGenders(existingPost.preferredGender);
    }
    if (existingPost) {
      return inferPreferredGenders(existingPost.promptText, existingPost.title);
    }
    return [];
  });

  const togglePreferredGender = (gender: PreferredGender) => {
    setPreferredGender((prev) =>
      prev.includes(gender) ? prev.filter((g) => g !== gender) : [...prev, gender]
    );
  };

  const [isPromptCopied, setIsPromptCopied] = useState(false);

  const handleCopyEditorPrompt = async () => {
    const textToCopy = promptText.trim();
    if (!textToCopy) {
      showToast('Prompt text is empty.');
      return;
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setIsPromptCopied(true);
      showToast('Prompt copied to clipboard!');
      window.setTimeout(() => setIsPromptCopied(false), 2000);
    } catch {
      showToast('Failed to copy prompt.');
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      const mainEl = document.querySelector('main');
      if (mainEl) mainEl.scrollTop = 0;
    }
  }, [editingPostId]);

  useEffect(() => {
    // Only load from existingPost if switching to a DIFFERENT post or when existingPost first arrives
    if (editingPostId && existingPost && existingPost.id !== loadedPostIdRef.current) {
      loadedPostIdRef.current = existingPost.id;
      setTitle(existingPost.title || '');
      setSlug(existingPost.slug || '');
      setCategory(existingPost.category || '');
      setPromptText(existingPost.promptText || '');
      setImageUrl(existingPost.imageUrl || '');
      setLocalImageBase64('');
      setUploadedFileInfo(null);
      setImageAlt(existingPost.imageAlt || existingPost.title || '');
      setImageFileName(existingPost.imageFileName || (existingPost.title ? generateImageFileNameFromTitle(existingPost.title) : ''));
      setCapturedWidth(existingPost.imageWidth);
      setCapturedHeight(existingPost.imageHeight);
      setVideoUrl(existingPost.videoUrl || '');
      setVideoFileName(
        existingPost.videoFileName ||
          (existingPost.title && isVideoPrompt(existingPost)
            ? generateVideoFileNameFromTitle(existingPost.title, existingPost.videoUrl)
            : '')
      );
      setUploadedVideoInfo(null);
      setAdditionalImages(Array.isArray(existingPost.additionalImages) ? existingPost.additionalImages : []);
      setStatus(existingPost.status === 'draft' ? 'draft' : 'published');
      setIsPremium(Boolean(existingPost.isPremium || existingPost.parameters?.isPremium));
      setIsNoIndex(Boolean(existingPost.isNoIndex));
      setPreferredAi((existingPost.preferredAi === 'ChatGPT' || existingPost.preferredAi === 'Gemini' || existingPost.preferredAi === 'Google Flow') ? existingPost.preferredAi : '');
      setPreferredGender(
        Array.isArray(existingPost.preferredGender)
          ? normalizePreferredGenders(existingPost.preferredGender)
          : inferPreferredGenders(existingPost.promptText, existingPost.title)
      );
      setAffiliateProducts(Array.isArray(existingPost.affiliateProducts) ? existingPost.affiliateProducts : []);
      if (existingPost.articleContent) setArticleContent(existingPost.articleContent);
      if (Array.isArray(existingPost.tags) && existingPost.tags.length > 0) {
        setTags(existingPost.tags);
      }
      if (existingPost.seo?.metaTitle) setMetaTitle(existingPost.seo.metaTitle);
      if (existingPost.seo?.metaDescription) setMetaDescription(existingPost.seo.metaDescription);
      if (existingPost.seo?.focusKeyword) setFocusKeyword(existingPost.seo.focusKeyword);
    } else if (!editingPostId && loadedPostIdRef.current !== null) {
      // Switched from editing to new post creation mode
      loadedPostIdRef.current = null;
      setTitle('');
      setSlug('');
      setCategory(categories[0]?.name || 'Photorealistic & Portraits');
      setPromptText('');
      setImageUrl('');
      setLocalImageBase64('');
      setUploadedFileInfo(null);
      setImageAlt('');
      setImageFileName('');
      setCapturedWidth(undefined);
      setCapturedHeight(undefined);
      setVideoUrl('');
      setVideoFileName('');
      setUploadedVideoInfo(null);
      setAdditionalImages([]);
      setStatus('published');
      setIsPremium(false);
      setIsNoIndex(false);
      setPreferredAi('');
      setPreferredGender([]);
      setAffiliateProducts([]);
      setArticleContent(
        isVideoMode
          ? ''
          : '## How to Use This Prompt\n\nRun this prompt in your favorite AI image generator to produce photorealistic results.'
      );
      setTags(isVideoMode ? ['AI Video', 'Cinematic', 'Motion'] : ['AI Prompt', 'Photorealistic', 'Masterpiece']);
      setMetaTitle('');
      setMetaDescription('');
      setFocusKeyword('');
    }
  }, [editingPostId, existingPost, categories, isVideoMode]);
  const [articleContent, setArticleContent] = useState(
    () =>
      existingPost?.articleContent ||
      '## How to Use This Prompt\n\nRun this prompt in your favorite AI image generator to produce photorealistic results.'
  );
  
  // Interactive Tags Array State
  const [tags, setTags] = useState<string[]>(() => {
    if (existingPost?.tags && existingPost.tags.length > 0) {
      return existingPost.tags;
    }
    return ['AI Prompt', 'Photorealistic', 'Masterpiece'];
  });
  const [newTagInput, setNewTagInput] = useState('');
  const [isAutoTaxonomyRunning, setIsAutoTaxonomyRunning] = useState(false);
  const [aiSuggestedCategory, setAiSuggestedCategory] = useState<string | null>(null);
  const [aiSuggestedTags, setAiSuggestedTags] = useState<string[]>([]);
  const [isAddingCustomCat, setIsAddingCustomCat] = useState(false);
  const [customCatInput, setCustomCatInput] = useState('');
  const [isPushModalOpen, setIsPushModalOpen] = useState(false);

  const handleCreateAndAssignCategory = async (rawCatName: string) => {
    const trimmed = rawCatName.trim();
    if (!trimmed) return;
    
    // Check if already exists in categories
    const existing = categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      setCategory(existing.name);
      setCustomCatInput('');
      setIsAddingCustomCat(false);
      showToast(`Selected existing category: "${existing.name}"`);
      return;
    }

    const cleanSlug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;

    const newCategory: Category = {
      id: `cat-${cleanSlug}-${Date.now().toString(36)}`,
      name: trimmed,
      slug: cleanSlug,
      iconName: 'Sparkles',
      description: `Curated collection of ${trimmed} copy-paste AI photo prompts.`,
      color: '#E60023',
      badgeBg: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
      count: 1,
    };

    try {
      await saveCategory(newCategory);
      setCategory(trimmed);
      setCustomCatInput('');
      setIsAddingCustomCat(false);
      showToast(`Created and assigned new category: "${trimmed}"`);
    } catch (e: any) {
      setCategory(trimmed);
      showToast(`Assigned category: "${trimmed}"`);
    }
  };

  // SEO Meta
  const [metaTitle, setMetaTitle] = useState(() => existingPost?.seo?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(
    () => existingPost?.seo?.metaDescription || ''
  );
  const [focusKeyword, setFocusKeyword] = useState(
    () => existingPost?.seo?.focusKeyword || ''
  );

  // AI Taxonomy Auto-Detection: manages Category and Tags automatically from Title/Prompt/Image
  const handleAutoTaxonomy = async (customTitle?: string, customPrompt?: string) => {
    const activeTitle = (customTitle ?? title).trim();
    const activePrompt = (customPrompt ?? promptText).trim();

    if (!activeTitle && !activePrompt && !imageUrl) {
      showToast('Please enter a title, prompt text, or upload an image first');
      return;
    }

    setIsAutoTaxonomyRunning(true);
    try {
      const res = await fetch('/api/gemini/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'auto_categorize_and_tag',
          title: activeTitle,
          promptText: activePrompt,
          categories: categories.map((c) => c.name),
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        const { category: detectedCat, tags: detectedTags, metaDescription: detectedDesc } = data.data;
        if (detectedCat) {
          const incomingCat = detectedCat.trim();
          const existing = categories.find(
            (c) =>
              c.name.toLowerCase() === incomingCat.toLowerCase() ||
              c.slug.toLowerCase() === incomingCat.toLowerCase().replace(/[^a-z0-9]+/g, '-')
          );
          if (existing) {
            setCategory(existing.name);
          } else if (incomingCat) {
            await handleCreateAndAssignCategory(incomingCat);
          }
          setAiSuggestedCategory(incomingCat);
        }
        if (Array.isArray(detectedTags) && detectedTags.length > 0) {
          const activeCatLower = (detectedCat || category).trim().toLowerCase();
          const cleanDetected = cleanTagsArray(detectedTags).filter(
            (t) => t.toLowerCase() !== activeCatLower
          );
          setTags((prev) => cleanTagsArray([...cleanDetected, ...prev]).slice(0, 12));
          setAiSuggestedTags(cleanDetected);
        }
        if (detectedDesc && !metaDescription) {
          setMetaDescription(detectedDesc);
        }
        showToast(`AI Auto-Assigned Category "${detectedCat}" & ${detectedTags?.length || 0} unique tags`);
      }
    } catch (err) {
      console.error('Auto taxonomy failed:', err);
    } finally {
      setIsAutoTaxonomyRunning(false);
    }
  };

  const handleAddTag = (tagToAdd: string) => {
    const canonical = canonicalizeTag(tagToAdd);
    if (!canonical) return;
    setTags((prev) => cleanTagsArray([...prev, canonical]));
    setNewTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t.toLowerCase() !== tagToRemove.toLowerCase()));
  };

  // AI Generator state
  const [aiTopic, setAiTopic] = useState('');
  const [autoFillMode, setAutoFillMode] = useState<'title' | 'image'>('image');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

  // Manual File Upload Handler
  const [isSavingPost, setIsSavingPost] = useState(false);

  const convertImageToWebpInBrowser = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (!dataUrl) {
          resolve('');
          return;
        }

        const img = document.createElement('img');
        img.onload = () => {
          // Only skip re-encoding if it is already a small, appropriately sized WebP
          if (
            file.type === 'image/webp' &&
            file.size <= 250 * 1024 &&
            img.width <= 1600 &&
            img.height <= 1600
          ) {
            resolve(dataUrl);
            return;
          }

          const maxDimension = 1600;
          let width = img.width;
          let height = img.height;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);

          // Always convert to WebP in browser; step down quality if needed so upload stays below limit
          const qualities = [0.90, 0.82, 0.72];
          for (const q of qualities) {
            try {
              const webpData = canvas.toDataURL('image/webp', q);
              if (webpData && webpData.startsWith('data:image/webp')) {
                if (webpData.length <= 2_400_000 || q === qualities[qualities.length - 1]) {
                  resolve(webpData);
                  return;
                }
                continue;
              }
            } catch {}
            const jpgData = canvas.toDataURL('image/jpeg', q);
            if (jpgData.length <= 2_400_000 || q === qualities[qualities.length - 1]) {
              resolve(jpgData);
              return;
            }
          }
          const finalWebp = canvas.toDataURL('image/webp', 0.8);
          resolve(
            finalWebp && finalWebp.startsWith('data:image/webp')
              ? finalWebp
              : canvas.toDataURL('image/jpeg', 0.8)
          );
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  const uploadWebpToGitHub = async (
    webpDataUri: string,
    targetPublicId: string,
    folder = 'prompts'
  ): Promise<string> => {
    const upRes = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: webpDataUri,
        folder,
        publicId: targetPublicId,
      }),
    });
    const upJson = await upRes.json().catch(() => ({}));
    if (!upRes.ok || !upJson?.success || !upJson?.url) {
      throw new Error(upJson?.error || `Image upload failed (${upRes.status})`);
    }
    if (upJson.provider === 'fallback' || String(upJson.url).startsWith('data:')) {
      throw new Error(upJson?.warning || upJson?.message || 'Cloud upload returned local base64 fallback.');
    }
    return String(upJson.url);
  };

  const captureVideoPosterInBrowser = (
    file: File
  ): Promise<{ dataUri: string; width: number; height: number } | null> => {
    return new Promise((resolve) => {
      if (typeof document === 'undefined' || typeof URL === 'undefined') {
        resolve(null);
        return;
      }
      const objectUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';

      let settled = false;
      const cleanup = () => {
        try {
          URL.revokeObjectURL(objectUrl);
          video.removeAttribute('src');
          video.load();
        } catch {}
      };
      const finish = (res: { dataUri: string; width: number; height: number } | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        cleanup();
        resolve(res);
      };

      const timeoutId = window.setTimeout(() => finish(null), 5000);

      const drawFrame = () => {
        try {
          const vw = video.videoWidth || 0;
          const vh = video.videoHeight || 0;
          if (!vw || !vh) {
            finish(null);
            return;
          }
          const maxDim = 1200;
          let width = vw;
          let height = vh;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish({ dataUri: '', width: vw, height: vh });
            return;
          }
          ctx.drawImage(video, 0, 0, width, height);
          const webp = canvas.toDataURL('image/webp', 0.85);
          const dataUri =
            webp && webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
          finish({ dataUri, width: vw, height: vh });
        } catch {
          finish(null);
        }
      };

      video.onloadeddata = () => {
        const targetSeek =
          Number.isFinite(video.duration) && video.duration > 0.25 ? 0.2 : 0;
        if (targetSeek > 0 && Math.abs(video.currentTime - targetSeek) > 0.05) {
          video.onseeked = () => drawFrame();
          try {
            video.currentTime = targetSeek;
          } catch {
            drawFrame();
          }
        } else {
          drawFrame();
        }
      };
      video.onerror = () => finish(null);
      video.src = objectUrl;
    });
  };

  const resolveDraftSlug = (input: string): string =>
    resolveUniquePromptSlug(input, posts, existingPost?.id);

  const handleVideoFileUpload = async (file: File) => {
    const isValidVideo =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name);
    if (!isValidVideo) {
      showToast('Please select a valid video file (MP4, WebM, MOV, M4V).');
      return;
    }

    if (file.size > 24 * 1024 * 1024) {
      showToast('Video exceeds 24MB GitHub upload limit — paste a Direct Video URL instead.');
      return;
    }

    setIsUploadingVideo(true);
    try {
      const formattedSize =
        file.size / 1024 < 1024
          ? `${Math.max(1, Math.round(file.size / 1024))} KB`
          : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

      setUploadedVideoInfo({ name: file.name, size: formattedSize });

      const rawSlugInput =
        slug || title || existingPost?.slug || file.name.replace(/\.[^/.]+$/, '');
      const targetSlug =
        (rawSlugInput ? resolveDraftSlug(rawSlugInput) : '') ||
        existingPost?.id ||
        `video-${Date.now()}`;

      const autoAlt = title.trim() || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      if (!imageAlt.trim()) setImageAlt(autoAlt);
      setVideoFileName(generateVideoFileNameFromTitle(targetSlug, file.name));

      // 1. Capture poster thumbnail & exact video dimensions in browser
      const captured = await captureVideoPosterInBrowser(file);
      if (captured?.width && captured?.height) {
        setCapturedWidth(captured.width);
        setCapturedHeight(captured.height);
      }

      if (captured?.dataUri) {
        setLocalImageBase64(captured.dataUri);
        setImageUrl(captured.dataUri);
        setImageFileName(`${targetSlug}-poster.webp`);
        try {
          const posterCdnUrl = await uploadWebpToGitHub(
            captured.dataUri,
            `${targetSlug}-poster`,
            'videos'
          );
          setImageUrl(posterCdnUrl);
          setLocalImageBase64('');
        } catch (posterErr) {
          console.warn('Video poster upload notice:', posterErr);
        }
      }

      // 2. Upload actual video via FormData (avoids JSON base64 overhead)
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'videos');
      formData.append('publicId', targetSlug);

      const upRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const upJson = await upRes.json().catch(() => ({}));
      if (!upRes.ok || !upJson?.success || !upJson?.url) {
        throw new Error(upJson?.error || `Video upload failed (${upRes.status})`);
      }

      setVideoUrl(String(upJson.url));
      showToast('Video uploaded to GitHub CDN with auto cover poster!');

      if (title.trim() || promptText.trim()) {
        handleAutoTaxonomy();
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload video');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Convert locally in browser to WebP first, then upload immediately to GitHub CDN
  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP, GIF, AVIF).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      showToast('File size exceeds 15MB limit.');
      return;
    }

    setIsUploadingImage(true);
    try {
      const webpDataUri = await convertImageToWebpInBrowser(file);
      if (!webpDataUri) {
        showToast('Failed to convert image to WebP in browser');
        return;
      }

      // Compute converted WebP size for display
      const base64Part = webpDataUri.split(',')[1] || '';
      const webpBytes = base64Part ? Math.floor((base64Part.length * 3) / 4) : file.size;
      const formattedSize =
        webpBytes / 1024 < 1024
          ? `${Math.max(1, Math.round(webpBytes / 1024))} KB`
          : `${(webpBytes / (1024 * 1024)).toFixed(1)} MB`;

      const webpFileName = `${file.name.replace(/\.[^/.]+$/, '') || 'prompt-image'}.webp`;
      setUploadedFileInfo({
        name: webpFileName,
        size: formattedSize,
      });

      const rawSlugInput =
        slug || title || existingPost?.slug || file.name.replace(/\.[^/.]+$/, '');
      const targetSlug =
        (rawSlugInput ? resolveDraftSlug(rawSlugInput) : '') ||
        existingPost?.id ||
        `prompt-${Date.now()}`;

      // Auto-set alt text and .webp filename from unique slug/title
      const autoAlt = title.trim() || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      setImageAlt(autoAlt);
      setImageFileName(generateImageFileNameFromTitle(targetSlug, webpFileName));

      // Show converted WebP preview right away while uploading to GitHub
      setLocalImageBase64(webpDataUri);
      setImageUrl(webpDataUri);

      try {
        const cdnUrl = await uploadWebpToGitHub(
          webpDataUri,
          isVideoMode ? `${targetSlug}-poster` : targetSlug,
          isVideoMode ? 'videos' : 'prompts'
        );
        setImageUrl(cdnUrl);
        setLocalImageBase64('');
        showToast(isVideoMode ? 'Cover poster uploaded to GitHub!' : 'Converted to WebP & uploaded to GitHub!');
      } catch (uploadErr: any) {
        console.warn('Immediate GitHub upload failed, keeping WebP staged:', uploadErr);
        showToast('Converted to WebP locally — GitHub upload will retry on Save.');
      }

      // Auto-assign category & tags if title or prompt is present
      if (!isVideoMode && (title.trim() || promptText.trim())) {
        handleAutoTaxonomy();
      }
    } catch {
      showToast('Failed to process image file');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Convert carousel slide images locally to WebP in browser and immediately upload each to GitHub
  const handleAdditionalFileUpload = async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (fileArray.length === 0) {
      showToast('Please select valid image file(s) (PNG, JPG, WebP, AVIF).');
      return;
    }

    setIsUploadingAdditional(true);
    try {
      const rawBaseInput = slug || title || existingPost?.slug || '';
      const baseSlug =
        (rawBaseInput ? resolveDraftSlug(rawBaseInput) : '') ||
        existingPost?.id ||
        `prompt-${Date.now()}`;
      const startIndex = additionalImages.length;

      const uploadedSlides: string[] = [];
      let uploadedToGitHubCount = 0;
      let stagedFallbackCount = 0;

      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        if (file.size > 15 * 1024 * 1024) {
          showToast(`File ${file.name} exceeds 15MB limit.`);
          continue;
        }

        const webpDataUri = await convertImageToWebpInBrowser(file);
        if (!webpDataUri) continue;

        try {
          const cdnUrl = await uploadWebpToGitHub(webpDataUri, `${baseSlug}-slide-${startIndex + uploadedSlides.length + 1}`);
          uploadedSlides.push(cdnUrl);
          uploadedToGitHubCount++;
        } catch (err) {
          console.warn(`Slide ${i + 1} immediate GitHub upload failed, keeping staged WebP:`, err);
          uploadedSlides.push(webpDataUri);
          stagedFallbackCount++;
        }
      }

      if (uploadedSlides.length > 0) {
        setAdditionalImages((prev) => [...prev, ...uploadedSlides]);
        if (stagedFallbackCount === 0) {
          showToast(
            `Converted ${uploadedToGitHubCount} ${uploadedToGitHubCount === 1 ? 'image' : 'images'} to WebP & uploaded to GitHub!`
          );
        } else {
          showToast(
            `Converted ${uploadedSlides.length} image(s) to WebP (${uploadedToGitHubCount} uploaded, ${stagedFallbackCount} will retry on Save).`
          );
        }
      }
    } catch {
      showToast('Failed to process slide images');
    } finally {
      setIsUploadingAdditional(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const dropped = e.dataTransfer.files[0];
      if (isVideoMode) {
        handleVideoFileUpload(dropped);
      } else {
        handleFileUpload(dropped);
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleSyncImageMetaFromTitle = () => {
    if (!title.trim()) {
      showToast('Please enter a post title first.');
      return;
    }
    const cleanAlt = title.trim();
    const uniqueSlug = resolveDraftSlug(slug || title);
    const cleanFileName = generateImageFileNameFromTitle(uniqueSlug, imageFileName);
    setImageAlt(cleanAlt);
    setImageFileName(cleanFileName);
    if (isVideoMode) {
      setVideoFileName(generateVideoFileNameFromTitle(uniqueSlug, videoFileName || videoUrl));
    }
    showToast(isVideoMode ? 'Video Alt Text and File Name refreshed from Title!' : 'Image Alt Text and File Name refreshed from Title!');
  };

  // Auto-generate unique slug from title if not custom
  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    const prevTitleSlug = slugify(title);
    const generatedSlug = newTitle.trim() ? resolveDraftSlug(newTitle) : '';

    if (!isEditing || !slug) {
      setSlug(generatedSlug);
    }
    if (!metaTitle) {
      setMetaTitle(`${newTitle} | Trending Copy Paste ${isVideoMode ? 'Video' : 'Photo'} Prompts`);
    }

    // Auto-update category based on title keywords
    const dynamicCat = detectCategoryFromText(newTitle);
    if (dynamicCat) {
      setCategory(dynamicCat);
    }

    // Auto-update alt text and file name from unique slug/title if matching or empty
    if (!imageAlt || imageAlt === title) {
      setImageAlt(newTitle);
    }
    const activeSlugForMeta = (!isEditing || !slug) ? generatedSlug : (slug || generatedSlug);
    if (
      !imageFileName ||
      imageFileName.startsWith(slug) ||
      (prevTitleSlug && imageFileName.startsWith(prevTitleSlug)) ||
      imageFileName === 'photo-prompt.webp'
    ) {
      setImageFileName(generateImageFileNameFromTitle(activeSlugForMeta || newTitle, imageFileName));
    }
    if (
      isVideoMode &&
      (!videoFileName ||
        videoFileName.startsWith(slug) ||
        (prevTitleSlug && videoFileName.startsWith(prevTitleSlug)) ||
        videoFileName.startsWith('video-prompt'))
    ) {
      setVideoFileName(generateVideoFileNameFromTitle(activeSlugForMeta || newTitle, videoFileName || videoUrl));
    }
  };

  // AI Copilot generation via Gemini server API with multi-model fallback & vision
  const handleGenerateWithAi = async () => {
    const effectiveTopic = aiTopic.trim() || title.trim();
    const effectiveImage = localImageBase64 || imageUrl;
    const effectiveMode = isVideoMode && autoFillMode === 'image' && !effectiveImage ? 'title' : autoFillMode;

    if (effectiveMode === 'title' && !effectiveTopic) {
      showToast('Please enter a Title or Prompt Concept for AI auto-fill');
      return;
    }

    if (effectiveMode === 'image' && !effectiveImage) {
      showToast(
        isVideoMode
          ? 'Please upload a video (or cover poster) first, or switch mode to Title / Concept.'
          : 'Please upload or select a Featured Image first to auto-fill from image'
      );
      return;
    }

    setIsAiGenerating(true);
    showToast(
      effectiveMode === 'image'
        ? isVideoMode
          ? 'Gemini Vision is analyzing the video cover frame...'
          : 'Gemini Vision is analyzing the uploaded image...'
        : 'Gemini is generating full prompt fields...'
    );

    try {
      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_full_post',
          mode: effectiveMode,
          topic: effectiveTopic || (isVideoMode ? 'Cinematic AI Video Scene' : 'Photorealistic Artwork Recreation'),
          image: effectiveMode === 'image' ? effectiveImage : undefined,
          tool: isVideoMode ? 'Sora' : 'Gemini',
          category,
          categories: categories.map((c) => c.name),
        }),
      });

      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const data = json.data;
        const newTitle = data.title || (effectiveMode === 'title' ? effectiveTopic : title);
        const uniqueSlug = resolveDraftSlug(data.slug || newTitle || title || `prompt-${Date.now()}`);

        if (newTitle) {
          setTitle(newTitle);
          setImageAlt(newTitle);
        }

        setSlug(uniqueSlug);
        setImageFileName(generateImageFileNameFromTitle(uniqueSlug, imageFileName));
        if (isVideoMode) {
          setVideoFileName(generateVideoFileNameFromTitle(uniqueSlug, videoFileName || videoUrl));
        }

        // Smart Category Assignment & Auto-Creation without Duplication
        let activeCategoryName = category;
        if (data.category && typeof data.category === 'string') {
          const incomingCat = data.category.trim();
          const existing = categories.find(
            (c) =>
              c.name.toLowerCase() === incomingCat.toLowerCase() ||
              c.slug.toLowerCase() === incomingCat.toLowerCase().replace(/[^a-z0-9]+/g, '-')
          );
          if (existing) {
            setCategory(existing.name);
            activeCategoryName = existing.name;
          } else if (incomingCat) {
            await handleCreateAndAssignCategory(incomingCat);
            activeCategoryName = incomingCat;
          }
          setAiSuggestedCategory(incomingCat);
        }

        // Tag Deduplication
        if (data.tags && Array.isArray(data.tags)) {
          const activeCatLower = activeCategoryName.toLowerCase();
          const seen = new Set<string>();
          const cleanTags: string[] = [];
          for (const t of data.tags) {
            const trimmed = String(t).trim().replace(/^#/, '');
            if (!trimmed) continue;
            const lower = trimmed.toLowerCase();
            if (lower === activeCatLower) continue;
            if (!seen.has(lower)) {
              seen.add(lower);
              cleanTags.push(trimmed);
            }
          }
          setTags(cleanTags.slice(0, 12));
        }

        if (data.articleContent) {
          setArticleContent(data.articleContent);
        }

        if (data.seo) {
          setMetaTitle(data.seo.metaTitle || `${newTitle} | Trending Copy Paste Photo Prompts`);
          setMetaDescription(data.seo.metaDescription || '');
          setFocusKeyword(data.seo.focusKeyword || newTitle);
        }

        if (json.fallback) {
          showToast('Fields auto-filled from prompt template!');
        } else {
          const modelNote = json.modelUsed ? ` (via ${json.modelUsed})` : '';
          showToast(`Auto-filled prompt fields successfully${modelNote}!`);
        }
      } else {
        showToast(json.error || 'Failed to generate prompt');
      }
    } catch (e: any) {
      showToast(e.message || 'AI request failed');
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleSave = async (publishStatus: 'published' | 'draft') => {
    if (isSavingPost) return;
    if (isUploadingImage || isUploadingAdditional || isUploadingVideo) {
      showToast('Please wait for media upload to GitHub to finish...');
      return;
    }

    if (!title.trim() || !promptText.trim()) {
      showToast('Title and Prompt Text are required.');
      return;
    }

    if (isVideoMode && publishStatus === 'published' && !videoUrl.trim()) {
      showToast('Please upload a video or enter a Video URL before publishing.');
      return;
    }

    const finalAlt = imageAlt.trim() || title.trim() || (isVideoMode ? 'AI Video Prompt' : 'AI Photo Prompt');
    const rawSlugInput = (slug || slugify(title) || `prompt-${Date.now()}`).trim();
    const finalSlug = resolveDraftSlug(rawSlugInput);
    if (finalSlug !== slug) {
      setSlug(finalSlug);
    }
    const baseTitleSlug = slugify(title);
    const trimmedFileName = imageFileName.trim();
    const finalFileName =
      !trimmedFileName || (baseTitleSlug && finalSlug !== baseTitleSlug && trimmedFileName === `${baseTitleSlug}.webp`)
        ? generateImageFileNameFromTitle(finalSlug, imageFileName)
        : trimmedFileName;
    const trimmedVideoFileName = videoFileName.trim();
    const finalVideoFileName = isVideoMode
      ? !trimmedVideoFileName ||
        (baseTitleSlug && finalSlug !== baseTitleSlug && trimmedVideoFileName.startsWith(`${baseTitleSlug}.`))
        ? generateVideoFileNameFromTitle(finalSlug, videoFileName || videoUrl)
        : trimmedVideoFileName
      : undefined;

    const chosenCat = (category || categories[0]?.name || 'Photorealistic & Portraits').trim();

    // Auto-create category in DB & context if not existing
    if (chosenCat && !categories.some((c) => c.name.toLowerCase() === chosenCat.toLowerCase())) {
      const cleanSlug = chosenCat
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;

      const newCategory: Category = {
        id: `cat-${cleanSlug}-${Date.now().toString(36)}`,
        name: chosenCat,
        slug: cleanSlug,
        iconName: 'Sparkles',
        description: `Curated collection of ${chosenCat} copy-paste AI photo prompts.`,
        color: '#E60023',
        badgeBg: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
        count: 1,
      };

      try {
        await saveCategory(newCategory);
      } catch (e) {
        console.warn('Auto category save error:', e);
      }
    }

    const postPayload: PromptPost = {
      id: existingPost ? existingPost.id : `prompt-${Date.now()}`,
      title,
      slug: finalSlug,
      category: chosenCat,
      aiTool: preferredAi || existingPost?.aiTool || (isVideoMode ? 'Sora' : 'ChatGPT'),
      mediaType: isVideoMode ? 'video' : 'image',
      promptText,
      imageUrl: isVideoMode
        ? imageUrl.trim()
        : imageUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80',
      imageAlt: finalAlt,
      imageFileName: finalFileName,
      ...(capturedWidth && capturedHeight ? { imageWidth: capturedWidth, imageHeight: capturedHeight } : {}),
      ...(isVideoMode ? { videoUrl: videoUrl.trim(), videoFileName: finalVideoFileName } : {}),
      additionalImages: isVideoMode ? [] : additionalImages.filter(Boolean),
      variables: [],
      articleContent,
      ...(Array.isArray(existingPost?.howToSteps) && existingPost.howToSteps.length > 0
        ? { howToSteps: existingPost.howToSteps }
        : {}),
      tags: cleanTagsArray(tags.length > 0 ? tags : [chosenCat || 'AI Prompt']),
      status: publishStatus,
      isPremium: Boolean(isPremium),
      isNoIndex: Boolean(isNoIndex),
      preferredAi: preferredAi || undefined,
      preferredGender: normalizePreferredGenders(preferredGender),
      affiliateProducts: affiliateProducts.filter((p) => p.amazonUrl.trim() && p.label.trim()),
      parameters: {
        ...(existingPost?.parameters || {}),
        isPremium: Boolean(isPremium),
      },
      viewsCount: existingPost?.viewsCount || 0,
      copiesCount: existingPost?.copiesCount || 0,
      likesCount: existingPost?.likesCount || 0,
      author: {
        name: 'tool.reelz',
        avatar: '/logo.png',
        role: 'Author',
      },
      seo: {
        metaTitle: metaTitle || `${title} | Trending Copy Paste ${isVideoMode ? 'Video' : 'Photo'} Prompts`,
        metaDescription:
          metaDescription ||
          `Copy and paste this ${isVideoMode ? 'video' : 'photo'} prompt for ${title}.`,
        focusKeyword: focusKeyword || title,
      },
      createdAt: existingPost?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publishedAt:
        publishStatus === 'published'
          ? existingPost?.publishedAt || new Date().toISOString()
          : undefined,
    };

    setIsSavingPost(true);
    try {
      // Fallback upload only if cover image / video poster is still a local data URI (already converted to WebP)
      let finalImageUrl = postPayload.imageUrl;
      if (finalImageUrl && finalImageUrl.startsWith('data:image/')) {
        showToast(isVideoMode ? 'Uploading video cover poster to GitHub CDN...' : 'Uploading WebP cover image to GitHub CDN...');
        finalImageUrl = await uploadWebpToGitHub(
          finalImageUrl,
          isVideoMode ? `${finalSlug}-poster` : finalSlug,
          isVideoMode ? 'videos' : 'prompts'
        );
        setImageUrl(finalImageUrl);
        setLocalImageBase64('');
      }

      // Fallback upload only if any carousel slides are still local data URIs
      const finalAdditionalImages: string[] = [];
      for (let i = 0; i < (postPayload.additionalImages || []).length; i++) {
        const slideImg = postPayload.additionalImages![i];
        if (slideImg && slideImg.startsWith('data:image/')) {
          showToast(`Uploading WebP slide ${i + 1} to GitHub CDN...`);
          const uploadedSlideUrl = await uploadWebpToGitHub(slideImg, `${finalSlug}-slide-${i + 1}`);
          finalAdditionalImages.push(uploadedSlideUrl);
        } else if (slideImg) {
          finalAdditionalImages.push(slideImg);
        }
      }
      if (finalAdditionalImages.length > 0) {
        setAdditionalImages(finalAdditionalImages);
      }

      await savePost({
        ...postPayload,
        imageUrl: finalImageUrl,
        additionalImages: finalAdditionalImages,
        ...(existingPost
          ? {
              previousImageUrl: existingPost.imageUrl,
              previousAdditionalImages: existingPost.additionalImages || [],
            }
          : {}),
      } as PromptPost);
      setEditingPostId(null);
      setAdminSubView(listSubView);
    } catch (err: any) {
      showToast(err.message || 'Failed to upload media or save prompt');
    } finally {
      setIsSavingPost(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setEditingPostId(null);
              setAdminSubView(listSubView);
            }}
            className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
              {isVideoMode && <Video className="w-5 h-5 text-[#E60023]" />}
              <span>
                {isVideoMode
                  ? isEditing
                    ? 'Edit Video Prompt'
                    : 'Create New Video Prompt'
                  : isEditing
                    ? 'Edit Prompt Article'
                    : 'Create New Prompt Article'}
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!title.trim()) {
                showToast('Please enter a title before sending notification.');
                return;
              }
              setIsPushModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E60023] hover:bg-[#ad081b] text-white text-xs font-bold shadow-lg shadow-red-500/20 transition-all transform active:scale-95"
            id="btn-send-prompt-notification"
            title="Broadcast Push Notification for this Prompt"
          >
            <Bell className="w-4 h-4" />
            <span>Send Notification</span>
          </button>

          <button
            type="button"
            disabled={isSavingPost}
            onClick={() => handleSave('draft')}
            className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {isSavingPost ? 'Saving...' : 'Save Draft'}
          </button>

          <button
            type="button"
            disabled={isSavingPost}
            onClick={() => handleSave('published')}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-colors disabled:opacity-50"
            id="btn-publish-prompt-article"
          >
            {isSavingPost ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSavingPost ? 'Saving to Server...' : isEditing ? 'Update & Publish' : 'Publish to Main Domain'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Image Upload, Gemini AI Auto-Fill, Title & Prompt Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Featured Media Management: Photo OR Video Mode */}
          {isVideoMode ? (
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#E60023]" />
                  <span>Featured Video &amp; Cover Poster</span>
                </h3>
                {(videoUrl || imageUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoUrl('');
                      setUploadedVideoInfo(null);
                      setImageUrl('');
                      setLocalImageBase64('');
                      setUploadedFileInfo(null);
                    }}
                    className="text-[11px] font-semibold text-red-500 hover:text-red-600 hover:underline"
                  >
                    Clear Video
                  </button>
                )}
              </div>

              {/* Upload Method Switcher Tabs (Manual Upload vs Direct Video URL) */}
              <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-950 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setVideoSourceTab('upload')}
                  className={`flex-1 py-1.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    videoSourceTab === 'upload'
                      ? 'bg-white dark:bg-neutral-800 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVideoSourceTab('url')}
                  className={`flex-1 py-1.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    videoSourceTab === 'url'
                      ? 'bg-white dark:bg-neutral-800 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Video URL</span>
                </button>
              </div>

              <input
                type="file"
                ref={videoFileInputRef}
                accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/ogg,.mp4,.webm,.mov,.m4v,.ogv"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleVideoFileUpload(e.target.files[0]);
                    e.target.value = '';
                  }
                }}
                className="hidden"
                id="admin-video-file-input"
              />

              <input
                type="file"
                ref={fileInputRef}
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                    e.target.value = '';
                  }
                }}
                className="hidden"
                id="admin-video-poster-file-input"
              />

              {videoSourceTab === 'upload' && (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !isUploadingVideo && videoFileInputRef.current?.click()}
                  className={`relative p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all flex flex-col items-center justify-center text-center group ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 scale-[0.99]'
                      : 'border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-950/50 hover:border-blue-400 hover:bg-neutral-50 dark:hover:bg-neutral-950'
                  } ${isUploadingVideo ? 'opacity-70 cursor-wait' : ''}`}
                >
                  {isUploadingVideo ? (
                    <div className="flex flex-col items-center justify-center py-2">
                      <div className="w-10 h-10 rounded-full border-2 border-[#E60023] border-t-transparent animate-spin mb-3" />
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Uploading Video &amp; Auto-Generating Cover Poster...
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Pushing MP4/WebM directly to GitHub CDN
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/60 text-[#E60023] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Video className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-bold text-neutral-900 dark:text-white mb-1">
                        Click to browse or drag &amp; drop AI video
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        MP4, WebM, MOV or M4V (up to 24MB) — auto-captures cover thumbnail &amp; uploads to GitHub CDN
                      </p>
                      {uploadedVideoInfo && (
                        <div className="mt-3 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[200px]">{uploadedVideoInfo.name}</span>
                          <span>({uploadedVideoInfo.size})</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {videoSourceTab === 'url' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                      Direct Video Link (.mp4, .webm, .mov, jsDelivr CDN)
                    </label>
                    <input
                      type="url"
                      value={videoUrl}
                      onChange={(e) => {
                        setVideoUrl(e.target.value);
                        if (!imageAlt) setImageAlt(title);
                        if (!videoFileName) setVideoFileName(generateVideoFileNameFromTitle(title, e.target.value));
                      }}
                      placeholder="https://cdn.jsdelivr.net/gh/.../videos/sample.mp4"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                      Optional Cover Poster Image URL
                    </label>
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://... (auto-filled when uploading video)"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Active Video Preview Card */}
              {videoUrl && (
                <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-500">
                    <span>Current Video Preview</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      Ready on GitHub / CDN
                    </span>
                  </div>
                  <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden bg-black border border-neutral-200 dark:border-neutral-800 shadow-inner">
                    <video
                      src={getOptimizedVideoUrl(videoUrl)}
                      poster={imageUrl || undefined}
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => videoFileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-bold hover:bg-neutral-200 dark:hover:bg-neutral-700"
                      >
                        Replace Video
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingImage}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 disabled:opacity-50"
                      >
                        {isUploadingImage ? 'Uploading Poster...' : imageUrl ? 'Change Cover Poster' : '+ Upload Cover Poster'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setVideoUrl('');
                        setUploadedVideoInfo(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                    >
                      Remove Video
                    </button>
                  </div>
                </div>
              )}

              {/* Video SEO & Accessibility Meta */}
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950/70 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Video SEO &amp; Accessibility Meta</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSyncImageMetaFromTitle}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                    title="Auto-fill Alt Text and File Name from the post title"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Sync from Title</span>
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                    Video Caption / Alt Text (Title Auto-Fill)
                  </label>
                  <input
                    type="text"
                    value={imageAlt}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder={title || 'e.g. Cinematic Slow Motion Cyberpunk Street Video...'}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                    Video File Name (Clean Slug)
                  </label>
                  <input
                    type="text"
                    value={videoFileName}
                    onChange={(e) => setVideoFileName(e.target.value)}
                    placeholder={generateVideoFileNameFromTitle(title || 'video-prompt')}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-blue-600" />
                  <span>Featured Image &amp; Media</span>
                </h3>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setLocalImageBase64('');
                      setUploadedFileInfo(null);
                    }}
                    className="text-[11px] font-semibold text-red-500 hover:text-red-600 hover:underline"
                  >
                    Clear Image
                  </button>
                )}
              </div>

              {/* Upload Method Switcher Tabs (Only Manual Upload and Direct URL) */}
              <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-950 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setImageSourceTab('upload')}
                  className={`flex-1 py-1.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    imageSourceTab === 'upload'
                      ? 'bg-white dark:bg-neutral-800 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Manual Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImageSourceTab('url')}
                  className={`flex-1 py-1.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    imageSourceTab === 'url'
                      ? 'bg-white dark:bg-neutral-800 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Image URL</span>
                </button>
              </div>

              {/* TAB 1: Manual File Upload (Drag & Drop + File Picker) */}
              {imageSourceTab === 'upload' && (
                <div className="space-y-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileUpload(e.target.files[0]);
                        e.target.value = '';
                      }
                    }}
                    className="hidden"
                    id="admin-image-file-input"
                  />

                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => !isUploadingImage && fileInputRef.current?.click()}
                    className={`relative p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all flex flex-col items-center justify-center text-center group ${
                      isDragging
                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 scale-[0.99]'
                        : 'border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-950/50 hover:border-blue-400 hover:bg-neutral-50 dark:hover:bg-neutral-950'
                    } ${isUploadingImage ? 'opacity-70 cursor-wait' : ''}`}
                  >
                    {isUploadingImage ? (
                      <div className="flex flex-col items-center justify-center py-2">
                        <div className="w-10 h-10 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mb-3" />
                        <p className="text-xs font-bold text-neutral-900 dark:text-white">
                          Converting to WebP &amp; Uploading to GitHub...
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                          Optimizing image in browser before pushing to GitHub CDN
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                          <FileUp className="w-6 h-6" />
                        </div>
                        <p className="text-xs font-bold text-neutral-900 dark:text-white mb-1">
                          Click to browse or drag &amp; drop photo
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          PNG, JPG, WebP, AVIF or GIF — converts to WebP in browser &amp; uploads directly to GitHub
                        </p>
                        {uploadedFileInfo && (
                          <div className="mt-3 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="truncate max-w-[200px]">{uploadedFileInfo.name}</span>
                            <span>({uploadedFileInfo.size})</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: Direct Image URL */}
              {imageSourceTab === 'url' && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Direct Image Link (CDN, Unsplash, Imgur)
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      if (!imageAlt) setImageAlt(title);
                      if (!imageFileName) setImageFileName(generateImageFileNameFromTitle(title));
                    }}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white font-mono"
                  />
                </div>
              )}

              {/* Active Image Preview Card */}
              {imageUrl && (
                <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-500">
                    <span>Current Preview</span>
                    {imageUrl.startsWith('data:image/') ? (
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        {isUploadingImage ? 'Uploading WebP to GitHub...' : 'WebP ready locally — will retry upload on Save'}
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        Uploaded to GitHub CDN (WebP)
                      </span>
                    )}
                  </div>
                  <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden bg-neutral-950 border border-neutral-200 dark:border-neutral-800 shadow-inner group">
                    <img
                      src={imageUrl}
                      alt={imageAlt || title || 'Preview'}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-white text-neutral-900 text-xs font-bold shadow-md hover:bg-neutral-100"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl('');
                          setLocalImageBase64('');
                          setUploadedFileInfo(null);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold shadow-md hover:bg-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Multi-Image Carousel / Slider Photos (Pinterest Style) */}
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950/70 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <Layers className="w-3.5 h-3.5 text-[#E60023]" />
                    <span>Pinterest Carousel / Slider Photos</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 font-normal">
                      {additionalImages.length} additional {additionalImages.length === 1 ? 'photo' : 'photos'}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Add more photos to make this a multi-photo carousel slider. Users can slide through all photos in prompt cards and in the opened prompt modal.
                </p>

                {/* Hidden file input for manual slider images upload */}
                <input
                  ref={additionalFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleAdditionalFileUpload(e.target.files);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />

                {/* Upload Slider Images Button & Dropzone */}
                <div
                  onClick={() => additionalFileInputRef.current?.click()}
                  className="border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-[#E60023] dark:hover:border-[#E60023] rounded-2xl p-4 text-center cursor-pointer transition-all hover:bg-neutral-100 dark:hover:bg-neutral-900/60 flex flex-col items-center justify-center gap-2 group select-none"
                >
                  {isUploadingAdditional ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                      <Loader2 className="w-4 h-4 animate-spin text-[#E60023]" />
                      <span>Converting slide(s) to WebP &amp; uploading to GitHub...</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/60 text-[#E60023] flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-neutral-900 dark:text-white">
                          Click to upload slider images
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                          Auto-converts to WebP in browser &amp; uploads directly to GitHub (up to 15MB)
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Slider Thumbnails Preview */}
                {additionalImages.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-500">
                      <span className="flex items-center gap-1.5 font-bold text-neutral-800 dark:text-neutral-200">
                        <span>Uploaded Slides ({additionalImages.length})</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setAdditionalImages([]);
                            showToast('All carousel slides cleared');
                          }}
                          className="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 font-bold hover:underline cursor-pointer"
                        >
                          Clear All Slides
                        </button>
                        <button
                          type="button"
                          onClick={() => additionalFileInputRef.current?.click()}
                          className="text-[#E60023] hover:underline font-bold cursor-pointer"
                        >
                          + Add More Slides
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {additionalImages.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className="relative rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs p-1 flex flex-col group"
                        >
                          <div className="relative aspect-square rounded-xl overflow-hidden bg-neutral-950">
                            <img
                              src={imgUrl}
                              alt={`Slide ${idx + 2}`}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/80 text-[10px] font-black text-white shadow-xs">
                              Slide #{idx + 2}
                            </div>
                            {/* Prominent Always-Visible Circular Remove Button on Top Right */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAdditionalImages((prev) => prev.filter((_, i) => i !== idx));
                                showToast(`Removed Slide #${idx + 2}`);
                              }}
                              className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-white flex items-center justify-center shadow-lg transition-transform cursor-pointer border border-white/60 z-10"
                              title={`Remove Slide #${idx + 2}`}
                              aria-label={`Remove Slide #${idx + 2}`}
                            >
                              <X className="w-4 h-4 stroke-[2.5]" />
                            </button>
                          </div>
                          {/* Dedicated Bottom Remove Action Button */}
                          <div className="pt-2 pb-1 px-1 flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-neutral-500 truncate">
                              Photo #{idx + 2}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAdditionalImages((prev) => prev.filter((_, i) => i !== idx));
                                showToast(`Removed Slide #${idx + 2}`);
                              }}
                              className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/80 text-red-600 dark:text-red-400 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              title={`Remove Slide #${idx + 2}`}
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Image SEO: Alt Text & File Name (Auto-derived from Title) */}
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950/70 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Image SEO &amp; Accessibility Meta</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSyncImageMetaFromTitle}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                    title="Auto-fill Alt Text and File Name from the post title"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Sync from Title</span>
                  </button>
                </div>

                {/* Alt Text Input */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400">
                      Alt Text (Title Auto-Fill)
                    </label>
                    <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                      SEO Essential
                    </span>
                  </div>
                  <input
                    type="text"
                    value={imageAlt}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder={title || 'e.g. Cinematic 8K Golden Hour Portrait...'}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white"
                  />
                  <p className="text-[10px] text-neutral-500 mt-0.5">
                    Automatically set to prompt title prior to publishing for Google Image SEO.
                  </p>
                </div>

                {/* Image File Name Input */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400">
                      Image File Name (Clean Slug)
                    </label>
                    <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded">
                      Canonical
                    </span>
                  </div>
                  <input
                    type="text"
                    value={imageFileName}
                    onChange={(e) => setImageFileName(e.target.value)}
                    placeholder={generateImageFileNameFromTitle(title || 'photo-prompt')}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white font-mono text-[11px]"
                  />
                  <p className="text-[10px] text-neutral-500 mt-0.5">
                    Normalized filename slug derived from title for optimal CDN indexing.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Gemini AI Prompt Copilot Widget (Above Title) */}
          <div className="bg-gradient-to-br from-indigo-950/80 via-neutral-900 to-purple-950/80 p-6 rounded-3xl border border-indigo-800/60 shadow-xl text-white space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Gemini AI Auto-Fill</h3>
                  <p className="text-[10px] text-indigo-300">
                    Smart prompt creation with multi-model fallback
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                Active
              </span>
            </div>

            {/* Auto-Fill Source Selection Dropdown */}
            <div>
              <label className="block text-[11px] font-bold text-indigo-200 mb-1.5 flex items-center justify-between">
                <span>Auto-Fill Source</span>
                <span className="text-[10px] text-indigo-400 font-normal">Choose mode</span>
              </label>
              <select
                value={autoFillMode}
                onChange={(e) => setAutoFillMode(e.target.value as 'title' | 'image')}
                className="w-full px-3 py-2.5 text-xs rounded-xl bg-neutral-950 border border-indigo-700/60 text-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="image">Fill details based on Uploaded Image (Recommended)</option>
                <option value="title">Fill details based on Title / Concept</option>
              </select>
            </div>

            {/* Title / Concept Input Mode */}
            {autoFillMode === 'title' && (
              <div>
                <label className="block text-[11px] font-bold text-indigo-200 mb-1">
                  Prompt Concept / Subject
                </label>
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder={title.trim() ? `Using title: "${title.trim().slice(0, 30)}..."` : 'e.g. Cyberpunk samurai cat in neon Tokyo rain...'}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-950/80 border border-indigo-700/60 text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-indigo-400 mt-1">
                  Leave blank to use post title automatically.
                </p>
              </div>
            )}

            {/* Uploaded Image Mode Status */}
            {autoFillMode === 'image' && (
              <div className="p-3 rounded-xl bg-neutral-950/80 border border-indigo-700/50 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-indigo-200">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                    Uploaded Image Status
                  </span>
                  {imageUrl ? (
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/50">
                      Ready
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/50">
                      Image Needed
                    </span>
                  )}
                </div>

                {imageUrl ? (
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-indigo-700 relative bg-neutral-900">
                      <img
                        src={imageUrl}
                        alt="Uploaded preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="text-[11px] text-neutral-300 leading-tight">
                      <p className="font-semibold text-white truncate max-w-[140px]">
                        {uploadedFileInfo?.name || 'Featured Photo'}
                      </p>
                      <p className="text-[10px] text-indigo-300 mt-0.5">
                        Gemini Vision will reverse-engineer lighting, optics, and subject.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-[11px] text-neutral-400 mb-2">
                      No featured photo selected yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo Now</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={isAiGenerating}
              onClick={handleGenerateWithAi}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isAiGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>
                    {autoFillMode === 'image'
                      ? 'Analyzing Image with Gemini...'
                      : 'Generating with Gemini...'}
                  </span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>
                    {autoFillMode === 'image'
                      ? 'Auto-Fill Fields from Image'
                      : 'Auto-Fill All Post Fields'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Post Title */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-3">
            <label className="block text-xs font-bold text-neutral-500 uppercase tracking-wider">
              Article & Prompt Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Cinematic 8K Golden Hour Portrait with Hasselblad 50mm Lens..."
              className="w-full text-lg sm:text-xl font-bold px-4 py-3 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Master Prompt Box */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Primary Copy-Paste Prompt
                </h3>
              </div>

              <button
                type="button"
                onClick={handleCopyEditorPrompt}
                disabled={!promptText.trim()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isPromptCopied
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                    : 'bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700'
                }`}
                title="Copy prompt text"
              >
                {isPromptCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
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

            <p className="text-xs text-neutral-500">
              Enter the full ready-to-run prompt text with subjects, style descriptors, lighting instructions, and camera parameters.
            </p>

            <textarea
              rows={6}
              required
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Close-up editorial portrait of a young model with intricate facial details, cinematic lighting, 85mm lens, 8k --ar 16:9 --v 6.1"
              className="w-full p-4 rounded-2xl bg-neutral-950 text-neutral-100 border border-neutral-800 font-mono text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Right 1 Column: Categories & Taxonomy, SEO Meta Settings */}
        <div className="space-y-6">
          {/* Premium Prompt Toggle Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-amber-300/80 dark:border-amber-700/60 shadow-sm space-y-4 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
                  <Crown className="w-5 h-5 fill-amber-500/20" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <span>Premium Prompt</span>
                    {isPremium ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-black tracking-wider uppercase">
                        PRO ONLY
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-[9px] font-semibold">
                        FREE
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Gate prompt text for Pro Yearly subscribers
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  id="toggle-is-premium-prompt"
                  checked={isPremium}
                  onChange={(e) => setIsPremium(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            {isPremium ? (
              <div className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/40 p-3 rounded-2xl border border-amber-300/60 dark:border-amber-800/60">
                ✨ <strong>Premium Protected:</strong> This prompt card will display a PRO badge on the home page. Visitors can view full image, tags, and category, but prompt text will be locked with an upgrade CTA leading to the pricing page.
              </div>
            ) : (
              <p className="text-[11px] text-neutral-500">
                Standard prompt: public and free to copy for everyone.
              </p>
            )}
          </div>

          {/* Gender Preference Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-500/20">
                  <MaleIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2 flex-wrap">
                    <span>Gender Preference</span>
                    {preferredGender.includes('male') && preferredGender.includes('female') ? (
                      <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[9px] font-black tracking-wider uppercase">
                        MALE &amp; FEMALE
                      </span>
                    ) : preferredGender.includes('male') ? (
                      <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-black tracking-wider uppercase">
                        MALE
                      </span>
                    ) : preferredGender.includes('female') ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black tracking-wider uppercase">
                        FEMALE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-[9px] font-semibold">
                        NONE
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Select Male, Female, or both together for this prompt
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreferredGender(inferPreferredGenders(promptText, title))}
                className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[10px] font-bold text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer shrink-0"
                title="Auto-detect gender from prompt pronouns (he/she/user)"
              >
                Auto
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => togglePreferredGender('male')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  preferredGender.includes('male')
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/25'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                <MaleIcon className="w-4 h-4" />
                <span>Male</span>
              </button>
              <button
                type="button"
                onClick={() => togglePreferredGender('female')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  preferredGender.includes('female')
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/25'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                <FemaleIcon className="w-4 h-4" />
                <span>Female</span>
              </button>
            </div>
          </div>

          {/* Preferred In / Preferred AI Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <span>Preferred In AI</span>
                    {preferredAi ? (
                      <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[9px] font-black tracking-wider uppercase">
                        {preferredAi}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-[9px] font-semibold">
                        NONE
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Select preferred AI tool button to show on opened prompt card
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setPreferredAi('')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  preferredAi === ''
                    ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200'
                }`}
              >
                None
              </button>
              <button
                type="button"
                onClick={() => setPreferredAi('ChatGPT')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                  preferredAi === 'ChatGPT'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200'
                }`}
              >
                <span>ChatGPT</span>
              </button>
              <button
                type="button"
                onClick={() => setPreferredAi('Gemini')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                  preferredAi === 'Gemini'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200'
                }`}
              >
                <span>Gemini</span>
              </button>
              <button
                type="button"
                onClick={() => setPreferredAi('Google Flow')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                  preferredAi === 'Google Flow'
                    ? 'bg-[#E60023] text-white border-[#E60023] shadow-sm'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200'
                }`}
              >
                <span>Google Flow</span>
              </button>
            </div>
          </div>

          {/* NoIndex & Sitemap Exclude Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-red-300/80 dark:border-red-900/60 shadow-sm space-y-4 bg-gradient-to-br from-red-500/5 via-transparent to-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-500/20">
                  <FileText className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <span>NoIndex & Sitemap Exclude</span>
                    {isNoIndex ? (
                      <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[9px] font-black tracking-wider uppercase">
                        NOINDEX
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-[9px] font-semibold">
                        INDEXABLE
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Exclude this URL from search engine indexation & sitemap
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  id="toggle-is-noindex-prompt"
                  checked={isNoIndex}
                  onChange={(e) => setIsNoIndex(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            {isNoIndex ? (
              <div className="text-[11px] leading-relaxed text-red-800 dark:text-red-300 bg-red-100/70 dark:bg-red-950/40 p-3 rounded-2xl border border-red-300/60 dark:border-red-800/60">
                🚫 <strong>NoIndex Enabled:</strong> This prompt page will output `noindex, nofollow` robots meta tags and will be automatically removed from `sitemap.xml`. Search engines will not index or crawl this URL.
              </div>
            ) : (
              <p className="text-[11px] text-neutral-500">
                Indexable: Search engines can index and include this page in the sitemap.
              </p>
            )}
          </div>

          {/* Affiliate Products / Shopping Hotspots Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-orange-300/80 dark:border-orange-900/60 shadow-sm space-y-4 bg-gradient-to-br from-orange-500/5 via-transparent to-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center border border-orange-500/20">
                  <ShoppingBag className="w-5 h-5 text-orange-500" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <span>Affiliate Products / Attire</span>
                    <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[9px] font-black tracking-wider uppercase">
                      AMAZON
                    </span>
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Add product badges & Amazon affiliate links for items in this prompt image
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAffiliateProducts([
                    ...affiliateProducts,
                    {
                      id: `aff-${Date.now()}`,
                      type: 'saree',
                      label: '',
                      amazonUrl: '',
                    },
                  ]);
                }}
                className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
            </div>

            <div className="space-y-3 pt-2">
              {affiliateProducts.length === 0 ? (
                <div className="text-center py-4 bg-neutral-50 dark:bg-neutral-950 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-neutral-400 text-xs">
                  No affiliate products added yet. Click &quot;Add Product&quot; to attach T-shirts, Saree, Glasses, Shoes, etc.
                </div>
              ) : (
                affiliateProducts.map((prod, idx) => (
                  <div key={prod.id || idx} className="p-3.5 bg-neutral-50 dark:bg-neutral-950 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <select
                          value={prod.type}
                          onChange={(e) => {
                            const updated = [...affiliateProducts];
                            updated[idx].type = e.target.value as any;
                            setAffiliateProducts(updated);
                          }}
                          className="px-2.5 py-1.5 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 font-bold text-neutral-800 dark:text-neutral-200"
                        >
                          <option value="saree">🥻 Saree</option>
                          <option value="tshirt">👕 T-Shirt</option>
                          <option value="pant">👖 Pants</option>
                          <option value="dress">👗 Dress</option>
                          <option value="glasses">🕶️ Glasses</option>
                          <option value="shoes">👟 Shoes</option>
                          <option value="jacket">🧥 Jacket</option>
                          <option value="hat">👒 Hat</option>
                          <option value="accessories">💍 Accessories</option>
                          <option value="other">🛍️ Other</option>
                        </select>
                        <input
                          type="text"
                          value={prod.label}
                          onChange={(e) => {
                            const updated = [...affiliateProducts];
                            updated[idx].label = e.target.value;
                            setAffiliateProducts(updated);
                          }}
                          placeholder="Product Name (e.g. Silk Saree)"
                          className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAffiliateProducts(affiliateProducts.filter((_, i) => i !== idx));
                        }}
                        className="p-1.5 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 hover:bg-red-200 transition-colors"
                        title="Remove product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div>
                      <input
                        type="url"
                        value={prod.amazonUrl}
                        onChange={(e) => {
                          const updated = [...affiliateProducts];
                          updated[idx].amazonUrl = e.target.value;
                          setAffiliateProducts(updated);
                        }}
                        placeholder="Amazon Affiliate Link (https://amzn.to/...)"
                        className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Category & AI Taxonomy Manager */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#E60023]" />
                  <span>Category & Smart Tags</span>
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  AI auto-manages category & tags. You retain 100% control to edit, modify, or remove.
                </p>
              </div>
              <button
                type="button"
                disabled={isAutoTaxonomyRunning}
                onClick={() => handleAutoTaxonomy()}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#E60023] to-amber-600 hover:from-red-700 hover:to-amber-700 text-white text-[11px] font-bold shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
                title="AI auto-determines category & tags from title/prompt"
              >
                {isAutoTaxonomyRunning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Auto-Assigning...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Auto-Detect</span>
                  </>
                )}
              </button>
            </div>

            {/* Category Selection & Fast Auto-Create */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Category
                </label>
                <div className="flex items-center gap-2">
                  {aiSuggestedCategory && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                      <Check className="w-3 h-3" /> AI Matched
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAddingCustomCat(!isAddingCustomCat)}
                    className="text-[11px] font-bold text-red-600 dark:text-red-400 hover:underline"
                  >
                    {isAddingCustomCat ? 'Select Existing' : '+ New Category'}
                  </button>
                </div>
              </div>

              {!isAddingCustomCat ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white font-bold focus:ring-2 focus:ring-red-500 focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customCatInput}
                      onChange={(e) => setCustomCatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateAndAssignCategory(customCatInput);
                        }
                      }}
                      placeholder="Type new category name..."
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleCreateAndAssignCategory(customCatInput)}
                      className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      Create & Assign
                    </button>
                  </div>
                  <p className="text-[10px] text-neutral-500">
                    Will be auto-created in categories database and assigned to this prompt.
                  </p>
                </div>
              )}
            </div>

            {/* Interactive Tags Manager */}
            <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Assigned Tags ({tags.length})</span>
                </label>
                {tags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTags([])}
                    className="text-[10px] font-semibold text-red-500 hover:text-red-600 hover:underline"
                  >
                    Remove All
                  </button>
                )}
              </div>

              {/* Tag Pills Display with Delete (X) */}
              <div className="flex flex-wrap gap-1.5 min-h-[36px] p-2 bg-neutral-50 dark:bg-neutral-950 rounded-2xl border border-neutral-200 dark:border-neutral-800">
                {tags.length === 0 ? (
                  <span className="text-[11px] text-neutral-400 italic self-center px-1">
                    No tags added yet. Click &quot;AI Auto-Detect&quot; or type a tag below.
                  </span>
                ) : (
                  tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs font-semibold shadow-2xs group hover:border-red-300 dark:hover:border-red-800 transition-colors"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                        title={`Remove tag ${tag}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>

              {/* Add Custom Tag Input */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag(newTagInput);
                    }
                  }}
                  placeholder="Type a tag & press Enter or Comma..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white placeholder-neutral-400 focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddTag(newTagInput)}
                  disabled={!newTagInput.trim()}
                  className="px-3 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold hover:opacity-90 disabled:opacity-40 flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tag</span>
                </button>
              </div>

              {/* Quick AI Suggestions & Recommended Tag Chips */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Quick Add Suggested Tags:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    '8K',
                    'Cinematic',
                    'Photorealistic',
                    'Portrait',
                    'Studio Lighting',
                    'Anime',
                    'Cyberpunk',
                    'Hyperrealistic',
                    'Unreal Engine 5',
                    'Vintage 35mm',
                    ...(aiSuggestedTags || []),
                  ]
                    .filter((t, index, self) => self.indexOf(t) === index && !tags.includes(t))
                    .slice(0, 8)
                    .map((suggested) => (
                      <button
                        key={suggested}
                        type="button"
                        onClick={() => handleAddTag(suggested)}
                        className="px-2 py-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-[#E60023] hover:text-white text-neutral-600 dark:text-neutral-300 text-[10px] font-semibold transition-colors flex items-center gap-1 border border-neutral-200/60 dark:border-neutral-700/60"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>{suggested}</span>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>

          {/* SEO Meta Box */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-emerald-600" />
              <span>SEO Meta Settings</span>
            </h3>

            {/* Google SERP Snippet Preview */}
            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Google Search Preview
              </span>
              <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold truncate">
                {metaTitle || `${title || 'Prompt Title'} | Trending Copy Paste Photo Prompts`}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-500 font-mono truncate">
                https://zeenaprompt.com/{slug || 'sample-prompt'}
              </p>
              <p className="text-[11px] text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                {metaDescription || `Copy and paste this photo prompt for ${title}.`}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                SEO Meta Title
              </label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Enter title under 60 chars..."
                className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                SEO Meta Description
              </label>
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Enter meta description under 160 chars..."
                className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Focus Keyword
              </label>
              <input
                type="text"
                value={focusKeyword}
                onChange={(e) => setFocusKeyword(e.target.value)}
                placeholder="e.g. photorealistic portrait prompt"
                className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      <SendPushNotificationModal
        isOpen={isPushModalOpen}
        onClose={() => setIsPushModalOpen(false)}
        defaultTitle={title}
        defaultCategory={category}
        defaultImageUrl={imageUrl}
        defaultUrl={`/${slug || slugify(title) || 'explore'}`}
        defaultPromptText={promptText}
      />
    </div>
  );
};
