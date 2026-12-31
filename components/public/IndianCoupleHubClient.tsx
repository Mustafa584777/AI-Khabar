'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, Copy } from 'lucide-react';
import { playCopySound } from '@/lib/copy-sound';
import type { GuideFaqItem } from './FaceLockGuideClient';

interface CouplePromptDirectoryItem {
  title: string;
  href: string;
  group: 'Regional & Wedding' | 'Winter & Seasonal' | 'Everyday & Candid';
  summary: string;
  bestTool: string;
}

const COUPLE_DIRECTORY: CouplePromptDirectoryItem[] = [
  {
    title: 'Maharashtrian Couple Look Prompts',
    href: '/maharashtrian-couple-look-prompt',
    group: 'Regional & Wedding',
    summary: 'Paithani & Nauvari saree, Mundavalya pearl forehead band, and crisp white kurta-pheta portraits.',
    bestTool: 'ChatGPT & Gemini',
  },
  {
    title: 'Maharashtrian Wedding Couple Prompts',
    href: '/maharashtrian-wedding-look-couple-prompt-free',
    group: 'Regional & Wedding',
    summary: 'Sunlit temple mandap and warm heritage courtyard phera scenes with strict two-face lock.',
    bestTool: 'ChatGPT',
  },
  {
    title: 'Muslim Couple & Nikah Prompts',
    href: '/muslim-couple-prompt-chatgpt',
    group: 'Regional & Wedding',
    summary: 'Ivory chikankari sherwani, pastel gharara & modest dupatta styling in natural courtyard light.',
    bestTool: 'ChatGPT & Gemini',
  },
  {
    title: 'Indian Husband & Wife Prompts',
    href: '/indian-husband-and-wife-prompt-chatgpt',
    group: 'Everyday & Candid',
    summary: 'Everyday cozy home balcony, mirror selfie, and casual handloom saree couple snapshots.',
    bestTool: 'Gemini & ChatGPT',
  },
  {
    title: 'Winter Snow Mountain Saree Couple',
    href: '/winter-snow-mountain-saree-couple-photo-prompt',
    group: 'Winter & Seasonal',
    summary: 'Deep crimson silk saree with woven pashmina shawl & charcoal wool overcoat in Kashmir/Manali snow.',
    bestTool: 'Gemini',
  },
  {
    title: 'Retro 90s Polaroid Direct Flash Couple',
    href: '/retro-polaroid-direct-flash-couple-photo-prompt',
    group: 'Everyday & Candid',
    summary: 'Candid 35mm film camera direct-flash night portrait with real skin texture and zero CGI polish.',
    bestTool: 'Gemini & ChatGPT',
  },
  {
    title: 'Pre-Wedding Sunset Candid Couple',
    href: '/indian-pre-wedding-candid-sunset-couple-portrait-prompt',
    group: 'Regional & Wedding',
    summary: 'Golden-hour garden walk and natural laughter without heavy studio retouching.',
    bestTool: 'Gemini',
  },
  {
    title: 'Haldi Ceremony Yellow Couple Portrait',
    href: '/haldi-ceremony-yellow-couple-portrait-prompt',
    group: 'Winter & Seasonal',
    summary: 'Sunlit home terrace marigold garlands, light turmeric cheek smudges, and breathable yellow cotton.',
    bestTool: 'ChatGPT',
  },
  {
    title: 'Rajasthani Royal Palace Couple',
    href: '/rajasthani-royal-couple-palace-portrait-prompt',
    group: 'Regional & Wedding',
    summary: 'Udaipur sandstone jharokha arches, Bandhani poshak, and traditional safa styling.',
    bestTool: 'ChatGPT',
  },
  {
    title: 'Bengali Couple Traditional Wedding',
    href: '/bengali-couple-traditional-wedding-gemini-prompt',
    group: 'Regional & Wedding',
    summary: 'Red Banarasi saree with mukut-topor headgear and soft natural evening courtyard lighting.',
    bestTool: 'ChatGPT & Gemini',
  },
  {
    title: 'South Indian Husband & Wife Look',
    href: '/south-indian-husband-and-wife-prompt-in-english',
    group: 'Regional & Wedding',
    summary: 'Gold-border Kanjeevaram silk saree, jasmine veni, and veshti dhoti temple veranda scenes.',
    bestTool: 'ChatGPT',
  },
  {
    title: 'New Year 2027 Rooftop Couple Sparklers',
    href: '/new-year-couple-rooftop-sparkler-portrait-prompt',
    group: 'Winter & Seasonal',
    summary: 'Cozy winter knitwear on a city terrace holding warm handheld sparklers at midnight.',
    bestTool: 'Gemini',
  },
];

const MASTER_RECIPES = [
  {
    id: 'master-collage',
    title: '2-Person Side-by-Side Collage Lock (Regional / Wedding)',
    meta: 'Works best in ChatGPT Image & Gemini · 3:4 Vertical',
    prompt:
      'Use the attached side-by-side reference photo strictly without blending faces: lock the exact facial bone structure, nose, beard, and hairline of the man on the left, and the exact face, eyes, and smile of the woman on the right. Natural 50mm daylight wedding courtyard photograph, man wearing an ivory handloom cotton kurta, woman wearing a crimson silk saree with light gold border and small bindi. Soft late-afternoon shadows, authentic woven fabric creases, visible natural skin texture, zero airbrushing, 3:4 aspect ratio.',
  },
  {
    id: 'master-candid',
    title: 'Casual Everyday Street & Coffee Walk Couple',
    meta: 'Works best in Google Gemini · Natural Phone Camera Look',
    prompt:
      'Keep both partners’ faces from the uploaded two-person selfie 100% identical with zero beauty-filter smoothing. Candid smartphone 2x portrait walking side-by-side down a quiet sunlit cafe lane, relaxed genuine smiles, man in a rolled-sleeve olive linen shirt and woman in a breathable cotton kurti with oxidized silver jhumkas. Natural afternoon tree shade, slight motion authenticity, real skin pores, 3:4 portrait framing.',
  },
];

export const IndianCoupleHubClient: React.FC<{ faqs: GuideFaqItem[] }> = ({ faqs }) => {
  const [activeGroup, setActiveGroup] = useState<'All' | CouplePromptDirectoryItem['group']>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      playCopySound();
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {}
  };

  const visibleItems =
    activeGroup === 'All'
      ? COUPLE_DIRECTORY
      : COUPLE_DIRECTORY.filter((item) => item.group === activeGroup);

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Header */}
      <header className="space-y-5 border-b border-neutral-200 dark:border-neutral-800 pb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Topic Cluster Hub</span>
          <span aria-hidden="true">·</span>
          <span>Updated December 2026</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">12 Curated Couple Collections</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-950 dark:text-white leading-tight [text-wrap:balance]">
          Indian Couple AI Photo Prompts: Wedding, Regional &amp; Candid Hub
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-neutral-700 dark:text-neutral-300 max-w-3xl">
          Every Indian couple prompt style tested for dual face-lock accuracy and realistic skin texture—covering Maharashtrian, Muslim Nikah, Punjabi, Bengali, South Indian, Winter Snow Saree, and Retro 90s Polaroid looks without plastic CGI gloss.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link
            href="/ai-face-consistency-guide"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E60023] hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Dual Face-Lock Method</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/gemini-vs-chatgpt-photo-prompts"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Gemini vs ChatGPT Test</span>
          </Link>
        </div>
      </header>

      {/* Section 1: Master Dual-Face Templates */}
      <section className="space-y-5" aria-labelledby="master-formulas">
        <div className="space-y-1.5 max-w-2xl">
          <h2
            id="master-formulas"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            01. Master Dual Face-Lock Couple Formulas
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Upload a side-by-side selfie collage first, then paste either formula below to stop Gemini or ChatGPT from blending two faces.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {MASTER_RECIPES.map((recipe) => {
            const isCopied = copiedId === recipe.id;
            return (
              <div
                key={recipe.id}
                className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                        {recipe.title}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {recipe.meta}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(recipe.id, recipe.prompt)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E60023] hover:bg-red-700 text-white text-xs font-semibold transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 bg-neutral-50 dark:bg-neutral-950 p-3.5 rounded-xl border border-neutral-200/70 dark:border-neutral-800">
                    {recipe.prompt}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Filterable Directory of Dedicated Couple Hubs */}
      <section className="space-y-5" aria-labelledby="couple-directory">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h2
              id="couple-directory"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
            >
              02. Browse Couple Prompt Collections
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Open any dedicated hub below for sample visuals, custom variations, and step-by-step copy-paste guides.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 self-start">
            {(['All', 'Regional & Wedding', 'Winter & Seasonal', 'Everyday & Candid'] as const).map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => setActiveGroup(group)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeGroup === group
                    ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                {group}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="group p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <span>{item.group}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.bestTool}</span>
                </div>
                <h3 className="text-base font-bold text-neutral-950 dark:text-white group-hover:text-[#E60023] transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {item.summary}
                </p>
              </div>
              <div className="text-xs font-semibold text-[#E60023] inline-flex items-center gap-1 pt-1">
                <span>Open Prompts</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 3: FAQs */}
      <section className="space-y-5" aria-labelledby="couple-hub-faqs">
        <h2
          id="couple-hub-faqs"
          className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white"
        >
          03. Frequently Asked Questions
        </h2>

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors cursor-pointer min-h-[48px]"
                >
                  <h3 className="text-sm sm:text-base font-semibold text-neutral-950 dark:text-white">
                    {faq.question}
                  </h3>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#E60023]' : 'text-neutral-500'
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </article>
  );
};
