'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { playCopySound } from '@/lib/copy-sound';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  Layers,
  Lightbulb,
} from 'lucide-react';
import type {
  PromptFaqItem,
  PromptRelatedLink,
  PromptVariation,
} from '@/types/prompt';

interface AuthorityPromptHubSectionProps {
  postTitle: string;
  activeAi: 'Gemini' | 'ChatGPT' | 'Google Flow';
  promptVariations?: PromptVariation[];
  expertTips?: string[];
  faqs?: PromptFaqItem[];
  relatedLinks?: PromptRelatedLink[];
  onNavigate?: () => void;
  onOpenLink?: (href: string, label: string, e: React.MouseEvent<HTMLAnchorElement>) => void;
  onCopySuccess?: (label: string) => void;
}

interface NormalizedVariation {
  label: string;
  useCase: string;
  aspectRatio: string;
  prompt: string;
}

export function AuthorityPromptHubSection({
  postTitle,
  activeAi,
  promptVariations,
  expertTips,
  faqs,
  relatedLinks,
  onNavigate,
  onOpenLink,
  onCopySuccess,
}: AuthorityPromptHubSectionProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const normalizedVariations = useMemo<NormalizedVariation[]>(() => {
    if (!Array.isArray(promptVariations)) return [];
    return promptVariations
      .map((item, idx) => {
        if (!item || typeof item !== 'object') return null;
        const prompt = (
          typeof item.prompt === 'string' && item.prompt.trim()
            ? item.prompt
            : typeof item.promptText === 'string'
              ? item.promptText
              : ''
        ).trim();
        if (!prompt) return null;
        const label = (
          typeof item.label === 'string' && item.label.trim()
            ? item.label
            : typeof item.title === 'string' && item.title.trim()
              ? item.title
              : `Variation ${idx + 1}`
        ).trim();
        const useCase = (
          typeof item.useCase === 'string' && item.useCase.trim()
            ? item.useCase
            : typeof item.tool === 'string' && item.tool.trim()
              ? `Best for ${item.tool.trim()}`
              : ''
        ).trim();
        const aspectRatio =
          typeof item.aspectRatio === 'string' ? item.aspectRatio.trim() : '';
        return { label, useCase, aspectRatio, prompt };
      })
      .filter((entry): entry is NormalizedVariation => entry !== null);
  }, [promptVariations]);

  const hasVariations = normalizedVariations.length > 0;
  const hasTips = Array.isArray(expertTips) && expertTips.length > 0;
  const hasFaqs = Array.isArray(faqs) && faqs.length > 0;
  const hasLinks = Array.isArray(relatedLinks) && relatedLinks.length > 0;

  if (!hasVariations && !hasTips && !hasFaqs && !hasLinks) return null;

  const handleCopyVariation = async (text: string, label: string, idx: number) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cleanText);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = cleanText;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      playCopySound();
      setCopiedIdx(idx);
      onCopySuccess?.(label);
      setTimeout(() => setCopiedIdx(null), 2000);
    }
  };

  return (
    <div className="pt-4 mt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-5">
      {/* Multi-Intent Prompt Variations */}
      {hasVariations && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>More Copy-Paste Variations ({normalizedVariations.length})</span>
          </h2>
          <div className="space-y-2.5">
            {normalizedVariations.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-800/40 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-extrabold text-neutral-900 dark:text-white">
                      {item.label}
                    </h3>
                    {(item.useCase || item.aspectRatio) && (
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {item.useCase}
                        {item.useCase && item.aspectRatio ? ' • ' : ''}
                        {item.aspectRatio ? `Best Ratio: ${item.aspectRatio}` : ''}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyVariation(item.prompt, item.label, idx)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[11px] font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                  >
                    {copiedIdx === idx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400 dark:text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap font-mono bg-white dark:bg-neutral-900/70 rounded-xl p-2.5 border border-neutral-200/70 dark:border-neutral-800">
                  {item.prompt}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Original Troubleshooting & Face-Lock Tips */}
      {hasTips && (
        <div className="space-y-2">
          <h2 className="text-sm font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span>Face-Lock &amp; Troubleshooting Tips ({activeAi})</span>
          </h2>
          <ul className="space-y-1.5 text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 rounded-2xl p-3.5 list-disc list-inside">
            {expertTips!.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {/* People-Also-Ask FAQ Accordion */}
      {hasFaqs && (
        <div className="space-y-2">
          <h2 className="text-sm font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Frequently Asked Questions — {postTitle}</span>
          </h2>
          <div className="space-y-2">
            {faqs!.map((faq, idx) => (
              <details
                key={idx}
                className="group rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/30 px-3.5 py-2.5"
              >
                <summary className="flex items-center justify-between gap-2 text-xs font-bold text-neutral-900 dark:text-white cursor-pointer list-none">
                  <span>{faq.question}</span>
                  <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      )}

      {/* Contextual Internal Cluster Links */}
      {hasLinks && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Related Guides &amp; Free Tools
          </p>
          <div className="flex flex-wrap gap-2">
            {relatedLinks!.map((link, idx) => (
              <Link
                key={`${link.href}-${idx}`}
                href={link.href}
                data-in-memory-link="true"
                onClick={(e) => {
                  if (onOpenLink) {
                    onOpenLink(link.href, link.label, e);
                  } else {
                    onNavigate?.();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-blue-500/60 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
              >
                <span>{link.label}</span>
                <ArrowRight className="w-3 h-3 text-neutral-400" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
