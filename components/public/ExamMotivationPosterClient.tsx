'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Check, ChevronDown, Copy } from 'lucide-react';
import { playCopySound } from '@/lib/copy-sound';
import type { GuideFaqItem } from './FaceLockGuideClient';

type PosterFilter = 'All' | 'Boys' | 'Girls';

interface PosterPromptCard {
  id: string;
  title: string;
  quote: string;
  audience: Exclude<PosterFilter, 'All'>;
  bestFor: string;
  ratio: string;
  image: string;
  alt: string;
  prompt: string;
}

const POSTER_PROMPTS: PosterPromptCard[] = [
  {
    id: 'desk-lamp-boy',
    title: 'Late-Night Brass Desk Lamp Poster',
    quote: 'DISCIPLINE BEATS MOOD',
    audience: 'Boys',
    bestFor: 'Gemini · ChatGPT',
    ratio: '3:4 (A4/A3 Print)',
    image: '/images/prompts/exam-motivation-poster-desk-lamp-boy.jpg',
    alt: 'Young man studying late at night under a brass desk lamp beneath a framed Discipline Beats Mood poster',
    prompt:
      'Use the exact face identity, wavy dark hair, eyebrows, jawline, and subtle stubble of the young man from the uploaded reference photo with zero face drift. Replace his original outfit with a relaxed heather-charcoal knit crewneck sweater. Photorealistic editorial 3:4 wall poster photograph: seated at a clean dark walnut study desk late at night under a single warm brass desk lamp, calmly looking up from an open handwritten exam notebook with focused determination, a ceramic mug of black coffee, neatly stacked textbooks, and a minimalist desk clock beside him. Above the desk on a muted matte sage-grey wall hangs a clean minimalist cream typography print reading "DISCIPLINE BEATS MOOD". Authentic 35mm film grain, warm tungsten glow contrasting cool midnight window light, natural skin pores, zero neon, aspect ratio 3:4.',
  },
  {
    id: 'sunlit-window-girl',
    title: 'Sunlit Morning Study Window Poster',
    quote: 'QUIET WORK, LOUD RESULTS',
    audience: 'Girls',
    bestFor: 'Gemini · ChatGPT',
    ratio: '3:4 (Desk Wall Print)',
    image: '/images/prompts/exam-motivation-poster-sunlit-window-girl.jpg',
    alt: 'Young woman sitting by a sunlit open window with neat study planner and a Quiet Work Loud Results wall print',
    prompt:
      'Use only the exact natural face identity, eyes, eyebrows, gentle smile, and long wavy dark hair of the young woman from the uploaded reference photo—remove any neon borders, graphics, or text overlays from the reference. Dress her in an effortless cream cotton oversized shirt. Photorealistic editorial 3:4 study motivation poster photograph: sitting beside a sunlit wooden desk near a tall open window with sheer linen curtains billowing softly, golden morning light across neat handwritten study notes, pastel sticky tabs, and an open planner. Subtle framed minimalist matte wall print in the soft-focus background reading "QUIET WORK, LOUD RESULTS". Warm airy tones, 50mm f/1.8 shallow depth of field, authentic skin texture, calm determined expression, aspect ratio 3:4.',
  },
  {
    id: 'noir-library-boy',
    title: 'Monochrome Library Focus Poster',
    quote: 'ONE MORE CHAPTER',
    audience: 'Boys',
    bestFor: 'ChatGPT · Gemini',
    ratio: '3:4 (Gallery Poster)',
    image: '/images/prompts/exam-motivation-poster-noir-library-boy.jpg',
    alt: 'High-contrast black-and-white library study photograph with crisp serif quote One More Chapter',
    prompt:
      'Use the exact face identity, wavy dark hair, thick eyebrows, and sharp features of the young man from the uploaded reference photo with zero face drift. Dress him in a simple tailored black cotton collared shirt with sleeves rolled to the forearms. High-contrast monochrome black-and-white editorial 3:4 motivation poster photograph: dramatic diagonal window sunlight slicing across a quiet minimalist library table, illuminating him writing thoughtfully with a fountain pen in a linen-bound study journal beside stacked hardcover reference books. Generous clean dark negative space at the top featuring refined white editorial serif typography reading "ONE MORE CHAPTER". Timeless Kodak Tri-X fine-grain black-and-white photography, crisp shadows, zero clutter, authentic skin texture, aspect ratio 3:4.',
  },
  {
    id: 'rainy-study-girl',
    title: 'Rainy-Evening Cozy Focus Poster',
    quote: 'STAY STEADY, STAY READY',
    audience: 'Girls',
    bestFor: 'Gemini · ChatGPT',
    ratio: '3:4 (Wall / Story Base)',
    image: '/images/prompts/exam-motivation-poster-rainy-study-girl.jpg',
    alt: 'Young woman studying at a warm window desk on a rainy evening with Stay Steady Stay Ready quote',
    prompt:
      'Use only the exact natural face identity, eyes, nose, soft smile, and long wavy dark hair of the young woman from the uploaded reference photo—remove any borders, stickers, or text overlays from the reference. Dress her in a cozy olive-green knitted cardigan over a white tee. Photorealistic cozy 3:4 aesthetic exam motivation poster photograph: seated at a warm wooden window desk during a quiet rainy evening, soft rain droplets glistening on the dark glass window behind her, warm amber reading lamp illuminating open exam textbooks, muted highlighters, and a neat weekly study checklist on a cream clipboard. Clean warm serif typography along the upper dark margin reading "STAY STEADY, STAY READY". Authentic 35mm film look, warm shadows, genuine skin texture, peaceful focused mood, aspect ratio 3:4.',
  },
];

const QUOTE_SWAPS = [
  { mood: 'Board & Competitive Exams', quotes: '"SHOW UP DAILY", "FOCUS NOW, CELEBRATE LATER", "EARN THE QUIET PRIDE"' },
  { mood: 'Late-Night Revision', quotes: '"ONE MORE CHAPTER", "SMALL STEPS COMPOUND", "SILENT GRIND"' },
  { mood: 'Calm Minimalist Desk', quotes: '"STAY STEADY, STAY READY", "CLARITY OVER PANIC", "DO THE NEXT RIGHT HOUR"' },
];

const PRINT_SPECS = [
  { useCase: 'A4 Study Wall Print', ratio: '3:4', recommended: '210 × 297 mm · Matte 250gsm paper' },
  { useCase: 'A3 Framed Room Poster', ratio: '3:4', recommended: '297 × 420 mm · Soft-touch lamination' },
  { useCase: 'Phone Lockscreen Wallpaper', ratio: '9:16', recommended: '1080 × 1920 px · Extra top clock space' },
  { useCase: 'Laptop / Monitor Backdrop', ratio: '16:9', recommended: '1920 × 1080 px · Place quote on left third' },
];

export const ExamMotivationPosterClient: React.FC<{ faqs: GuideFaqItem[] }> = ({ faqs }) => {
  const [filter, setFilter] = useState<PosterFilter>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      playCopySound();
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        playCopySound();
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1800);
      } catch {}
      document.body.removeChild(textarea);
    }
  };

  const visiblePosters =
    filter === 'All' ? POSTER_PROMPTS : POSTER_PROMPTS.filter((p) => p.audience === filter);

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Hero Header */}
      <header className="space-y-5 border-b border-neutral-200 dark:border-neutral-800 pb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Study Room Visual Lab</span>
          <span aria-hidden="true">·</span>
          <span>ChatGPT &amp; Gemini Face-Lock</span>
          <span aria-hidden="true">·</span>
          <span>Updated December 2026</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-950 dark:text-white leading-tight [text-wrap:balance]">
          Aesthetic Exam Motivation Poster Prompts (Copy-Paste)
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-neutral-700 dark:text-neutral-300 max-w-3xl">
          Create print-ready study wall posters and lockscreens featuring your own face with zero drift. Each prompt keeps quotes crisp, lighting natural, and room moods free of neon clutter across Google Gemini and ChatGPT Image.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <a
            href="#poster-prompts"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E60023] hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Browse 4 Poster Prompts</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <Link
            href="/ai-face-consistency-guide"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Face-Lock Guide</span>
          </Link>
        </div>
      </header>

      {/* Section 1: Filterable Poster Gallery */}
      <section className="space-y-6" aria-labelledby="poster-prompts">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h2
              id="poster-prompts"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
            >
              01. Copy-Paste Study Poster Prompts
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Upload one sharp front-facing portrait first, paste the prompt below, and swap the quoted phrase inside quotation marks if you want a custom motto.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 self-start">
            {(['All', 'Boys', 'Girls'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab
                    ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                {tab === 'All' ? 'All Posters' : `For ${tab}`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visiblePosters.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                  <img
                    src={item.image}
                    alt={item.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-1.5">
                        <span>{item.audience}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.bestFor}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.ratio}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Quote: &ldquo;{item.quote}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.prompt)}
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
                    {item.prompt}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Pairing Poster with Real Weekly Schedule (Natural Contextual Bridge) */}
      <section
        className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8 space-y-4"
        aria-labelledby="pair-with-schedule"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/60 text-[#E60023] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h2
              id="pair-with-schedule"
              className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-white"
            >
              02. Pair Your Motivation Poster With a Real Study Schedule
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-neutral-700 dark:text-neutral-300">
              AI image generators are great for creating an inspiring wall print or phone lockscreen, but they still struggle with dense grids—often misspelling subjects, duplicating weekdays, or shifting exam times. The cleanest desk setup puts your AI motivation poster right beside an editable, print-ready weekly grid built with a free{' '}
              <a
                href="https://timetablecreator.online"
                target="_blank"
                rel="noopener"
                className="font-semibold text-[#E60023] underline decoration-red-400/60 underline-offset-4 hover:decoration-[#E60023]"
              >
                timetable maker
              </a>{' '}
              so you can adjust subjects and revision blocks in seconds instead of regenerating images.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Quote Swaps & Print Specs */}
      <section className="space-y-6" aria-labelledby="quote-and-print">
        <div className="space-y-1.5 max-w-2xl">
          <h2
            id="quote-and-print"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            03. Quote Swap Ideas &amp; Print Size Guide
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Short 2–4 word quotes render sharply inside ChatGPT and Gemini. Replace the text inside quotes in any prompt above before generating.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {QUOTE_SWAPS.map((group) => (
            <div
              key={group.mood}
              className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2"
            >
              <h3 className="text-sm font-bold text-neutral-950 dark:text-white">{group.mood}</h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {group.quotes}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950">
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Use Case
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Aspect Ratio
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Print / Display Tip
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs sm:text-sm">
                {PRINT_SPECS.map((row) => (
                  <tr key={row.useCase}>
                    <td className="py-3.5 px-5 font-semibold text-neutral-950 dark:text-white">
                      {row.useCase}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300 tabular-nums">
                      {row.ratio}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300">
                      {row.recommended}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: FAQs */}
      <section className="space-y-5" aria-labelledby="exam-poster-faqs">
        <h2
          id="exam-poster-faqs"
          className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white"
        >
          04. Frequently Asked Questions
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

      {/* Related Guides */}
      <section className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          More Prompt Guides
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/ai-face-consistency-guide"
            prefetch={false}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-[#E60023]/60 text-xs font-semibold text-neutral-900 dark:text-white transition-colors"
          >
            <span>AI Face Consistency Guide</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
          </Link>
          <Link
            href="/gemini-vs-chatgpt-photo-prompts"
            prefetch={false}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-[#E60023]/60 text-xs font-semibold text-neutral-900 dark:text-white transition-colors"
          >
            <span>Gemini vs ChatGPT Comparison</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
          </Link>
          <Link
            href="/ai-product-photography-prompts"
            prefetch={false}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-[#E60023]/60 text-xs font-semibold text-neutral-900 dark:text-white transition-colors"
          >
            <span>AI Product Photography Prompts</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
          </Link>
        </div>
      </section>
    </article>
  );
};
