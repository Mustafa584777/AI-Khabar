'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ChevronDown, ArrowRight } from 'lucide-react';
import { playCopySound } from '@/lib/copy-sound';
import type { GuideFaqItem } from './FaceLockGuideClient';

interface ScenarioTest {
  scenario: string;
  winner: 'Gemini' | 'ChatGPT' | 'Tie';
  why: string;
  testedTip: string;
}

const SCENARIO_TESTS: ScenarioTest[] = [
  {
    scenario: 'Outdoor Daylight Boy DP & Streetwear',
    winner: 'Gemini',
    why: 'Renders realistic tree shade, natural warm undertones, and subtle beard/hair micro-detail without waxy skin smoothing.',
    testedTip: 'Include "soft afternoon shade, 35mm everyday camera photo, natural skin pores".',
  },
  {
    scenario: 'Indian Husband & Wife 2-Person Collage',
    winner: 'ChatGPT',
    why: 'Separates left/right reference identities reliably during wedding, pre-wedding, and couple courtyard prompts.',
    testedTip: 'Upload a 1-image side-by-side selfie collage and label "left = man, right = woman".',
  },
  {
    scenario: 'Bandhani, Kanjeevaram & Nauvari Saree Drapes',
    winner: 'ChatGPT',
    why: 'Follows exact border weaving, pleat direction, and regional jewelry motifs (nath, mogra, jhumkas) closely.',
    testedTip: 'Name the specific textile and jewelry piece instead of writing "traditional outfit".',
  },
  {
    scenario: 'Cafe Window & Golden-Hour Natural Selfies',
    winner: 'Gemini',
    why: 'Matches natural warm window glow and subtle camera noise like an unedited smartphone portrait.',
    testedTip: 'Avoid "bokeh studio lighting" — write "window daylight, zero retouching, authentic snapshot".',
  },
  {
    scenario: 'Royal Enfield Bullet & Vehicle Proportions',
    winner: 'ChatGPT',
    why: 'Locks motorcycle tank shape, chrome spokes, and halogen round headlight geometry accurately beside riders.',
    testedTip: 'Specify "classic Royal Enfield Bullet 350 round headlight, chrome exhaust, spoked wheels".',
  },
];

interface KeywordSwap {
  avoid: string;
  useInstead: string;
  impact: string;
}

const REALISM_SWAPS: KeywordSwap[] = [
  {
    avoid: 'Cinematic 8K, Unreal Engine, masterpiece',
    useInstead: 'Natural 50mm lens daylight photograph, realistic texture',
    impact: 'Eliminates CGI plastic skin glow immediately',
  },
  {
    avoid: 'Flawless glowing skin, beauty portrait',
    useInstead: 'Natural unretouched skin with visible pores and real tone',
    impact: 'Stops AI from erasing facial identity and moles',
  },
  {
    avoid: 'Dramatic neon rim light, dark moody glow',
    useInstead: 'Soft afternoon window light or overcast outdoor shade',
    impact: 'Helps your uploaded selfie match scene lighting naturally',
  },
  {
    avoid: 'Indian couple looking cute in wedding clothes',
    useInstead: 'Man on left in ivory cotton kurta, woman on right in red Bandhani saree',
    impact: 'Prevents generic western gowns and swapped faces',
  },
];

interface PromptRecipe {
  id: string;
  title: string;
  bestModel: 'Gemini' | 'ChatGPT';
  ratio: string;
  prompt: string;
}

const TESTED_RECIPES: PromptRecipe[] = [
  {
    id: 'gemini-daylight',
    title: 'Gemini Natural Outdoor Daylight Formula (Solo)',
    bestModel: 'Gemini',
    ratio: '3:4',
    prompt:
      'Use the uploaded photo as strict identity reference and keep 100% of the person’s exact facial geometry, eyes, natural skin pores, and hair unchanged. Everyday candid 35mm outdoor portrait standing in soft late-afternoon tree shade along a quiet sandstone street wall. Relaxed posture, genuine slight smile, wearing natural cotton linen casual clothing. Authentic unedited smartphone daylight, zero plastic skin smoothing, aspect ratio 3:4.',
  },
  {
    id: 'chatgpt-collage',
    title: 'ChatGPT Couple & Traditional Attire Formula',
    bestModel: 'ChatGPT',
    ratio: '3:4',
    prompt:
      'Reference the uploaded side-by-side two-person photo strictly: preserve exact face, hairline, and expression of the man on the left, and exact face, eyes, and smile of the woman on the right with zero blending. Natural 50mm outdoor wedding courtyard photograph bathed in warm afternoon sunlight, subtle candid smiles, authentic handloom saree and cotton kurta weave visible, realistic skin micro-texture, aspect ratio 3:4.',
  },
];

const RELATED_HUBS = [
  { label: 'Boy Instagram DP Cafe Portrait', href: '/instagram-dp-stylish-boy-cafe-street-portrait-prompt' },
  { label: 'Girl Cafe Window Golden-Hour Portrait', href: '/instagram-girl-golden-hour-cafe-window-portrait-prompt' },
  { label: 'Pre-Wedding Sunset Couple Candid', href: '/indian-pre-wedding-candid-sunset-couple-portrait-prompt' },
  { label: 'Bandhani Saree Terrace Portrait', href: '/indian-girl-bandhani-saree-terrace-golden-hour-prompt' },
  { label: 'Minimalist DP Prompt for Boys', href: '/minimalist-dp-prompt-for-boy-chatgpt' },
  { label: 'Indian Couple AI Photo Prompts Hub', href: '/indian-couple-ai-photo-prompts' },
  { label: 'AI Product Photography Prompts Hub', href: '/ai-product-photography-prompts' },
  { label: 'Indian Husband & Wife Prompts', href: '/indian-husband-and-wife-prompt-chatgpt' },
  { label: 'Royal Enfield Bullet Boy Hub', href: '/royal-enfield-bullet-bike-boy-attitude-prompt' },
  { label: 'AI Face Consistency Field Guide', href: '/ai-face-consistency-guide' },
];

export const GeminiVsChatgptGuideClient: React.FC<{ faqs: GuideFaqItem[] }> = ({ faqs }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeModelFilter, setActiveModelFilter] = useState<'All' | 'Gemini' | 'ChatGPT'>('All');

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      playCopySound();
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {}
  };

  const filteredTests =
    activeModelFilter === 'All'
      ? SCENARIO_TESTS
      : SCENARIO_TESTS.filter((item) => item.winner === activeModelFilter);

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Header */}
      <header className="space-y-5 border-b border-neutral-200 dark:border-neutral-800 pb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Model Comparison Lab</span>
          <span aria-hidden="true">·</span>
          <span>Updated December 2026</span>
          <span aria-hidden="true">·</span>
          <span>Gemini vs ChatGPT</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-950 dark:text-white leading-tight [text-wrap:balance]">
          Gemini vs. ChatGPT Photo Prompts: Which Actually Looks Real?
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-neutral-700 dark:text-neutral-300 max-w-3xl">
          Not every AI model reads a copy-paste prompt the same way. Google Gemini excels at natural daylight skin texture, while ChatGPT wins on side-by-side couple face locking and intricate Indian textiles. Use this scenario breakdown and real-camera swap sheet to get clean photos on your first try.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link
            href="/ai-face-consistency-guide"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E60023] hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Open Face-Lock Guide</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/free-gemini-watermark-remover-online"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Remove Gemini Watermark</span>
          </Link>
        </div>
      </header>

      {/* Section 1: Scenario Winners Filter */}
      <section className="space-y-5" aria-labelledby="scenario-verdicts">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h2
              id="scenario-verdicts"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
            >
              Real-World Portrait Winner by Style
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Filter by model to see where each tool consistently outperforms on real selfie edits.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 self-start">
            {(['All', 'Gemini', 'ChatGPT'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveModelFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeModelFilter === tab
                    ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
          {filteredTests.map((row) => (
            <div key={row.scenario} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6">
              <div className="md:col-span-4 space-y-1.5">
                <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                  {row.scenario}
                </h3>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                    row.winner === 'Gemini'
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70'
                  }`}
                >
                  Winner: {row.winner}
                </span>
              </div>
              <div className="md:col-span-8 space-y-2 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                <p>{row.why}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  <strong className="font-semibold text-neutral-800 dark:text-neutral-200">Pro phrase:</strong>{' '}
                  {row.testedTip}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Anti-Cinematic / Realism Keyword Swaps */}
      <section className="space-y-5" aria-labelledby="realism-swaps">
        <div className="space-y-2 max-w-2xl">
          <h2
            id="realism-swaps"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            Stop Fake Skin: What to Replace in Prompts
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Old Midjourney buzzwords ruin Gemini and ChatGPT portraits. Swap them for authentic lens and lighting instructions.
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950">
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 w-[34%]">
                    Avoid (Causes CGI Look)
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-950 dark:text-white w-[36%]">
                    Use Instead (Real Camera Look)
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 w-[30%]">
                    Visual Result
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs sm:text-sm">
                {REALISM_SWAPS.map((swap) => (
                  <tr key={swap.avoid}>
                    <td className="py-3.5 px-5 text-neutral-500 dark:text-neutral-400 line-through align-top">
                      {swap.avoid}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-neutral-950 dark:text-white align-top">
                      {swap.useInstead}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300 align-top">
                      {swap.impact}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Tested Templates */}
      <section className="space-y-5" aria-labelledby="model-templates">
        <div className="space-y-2 max-w-2xl">
          <h2
            id="model-templates"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            Copy-Paste Realism Starter Formulas
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Ready-to-paste structures calibrated separately for Google Gemini and ChatGPT Image.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {TESTED_RECIPES.map((recipe) => {
            const isCopied = copiedId === recipe.id;
            return (
              <div
                key={recipe.id}
                className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                        {recipe.title}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        Best on {recipe.bestModel} · Aspect Ratio {recipe.ratio}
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

      {/* Section 4: FAQ Accordion */}
      <section className="space-y-5" aria-labelledby="comparison-faqs">
        <h2
          id="comparison-faqs"
          className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white"
        >
          Frequently Asked Questions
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

      {/* Section 5: Explore Live Hubs */}
      <section className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-neutral-950 dark:text-white">
            Explore Freshly Updated Realistic Prompt Hubs
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
            Every hub below includes multiple ready-to-copy variations tailored to Gemini and ChatGPT.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {RELATED_HUBS.map((hub) => (
            <Link
              key={hub.href}
              href={hub.href}
              prefetch={false}
              className="px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-900 dark:text-neutral-100 transition-colors"
            >
              {hub.label}
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
};
