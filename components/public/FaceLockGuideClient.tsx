'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ChevronDown, ArrowRight } from 'lucide-react';
import { playCopySound } from '@/lib/copy-sound';

interface AnchorSnippet {
  id: string;
  title: string;
  whenToUse: string;
  snippet: string;
}

const FACE_LOCK_ANCHORS: AnchorSnippet[] = [
  {
    id: 'solo-lock',
    title: '01. Solo Portrait Face-Lock Prefix',
    whenToUse: 'Prepend at the very start of any ChatGPT or Gemini portrait prompt',
    snippet:
      'Use the uploaded photo as the strict identity reference. Preserve 100% of the subject’s original facial bone structure, eye shape, nose bridge, eyebrows, hairline, beard pattern, and natural skin tone without beautification or age alteration. Render realistic skin pores and natural lighting.',
  },
  {
    id: 'couple-lock',
    title: '02. Husband & Wife Collage Anchor',
    whenToUse: 'Use after merging both clear front selfies side-by-side into one image',
    snippet:
      'Reference the uploaded two-person side-by-side photo: keep the exact face, expression, and hairline of the man on the left for the husband, and keep the exact face, eyes, and smile of the woman on the right for the wife. Zero face-swapping or blending between the two people.',
  },
  {
    id: 'anti-plastic',
    title: '03. Anti-Plastic Realism Suffix',
    whenToUse: 'Append at the end of any prompt to stop waxy AI skin',
    snippet:
      'Shot on 50mm lens, authentic everyday lighting, subtle natural skin micro-texture, visible fabric weave, realistic shadows, zero airbrushed smoothing, zero CGI glow.',
  },
  {
    id: 'cultural-attire',
    title: '04. Regional Indian Attire Lock',
    whenToUse: 'Prevents generic bridal swaps on Maharashtrian, South Indian, Pahadi & Punjabi edits',
    snippet:
      'Maintain traditional regional garment geometry faithfully without mixing western cuts: crisp handloom pleats, culturally accurate nose ring or bindi placement, and natural daylight jewelry reflections.',
  },
];

const MODEL_COMPARISON = [
  {
    criteria: 'Exact Face Shape & Eye Similarity',
    chatgpt: 'High when prompt stays concise and avoids sunglasses',
    gemini: 'Very high on front-lit natural portraits with minimal filters',
  },
  {
    criteria: 'Natural Indian Skin Tone & Texture',
    chatgpt: 'Can warm/saturate golden-hour edits unless pores are specified',
    gemini: 'More natural daylight undertones and subtle micro-grain',
  },
  {
    criteria: 'Regional Saree, Nath & Jewelry Accuracy',
    chatgpt: 'Strong on layered Kasavu, Nauvari & intricate zari patterns',
    gemini: 'Clean floral garlands and Pahadi dupatta drapes',
  },
  {
    criteria: 'Two-Person Couple Face Separation',
    chatgpt: 'Very reliable using a 1-image side-by-side collage',
    gemini: 'Good when left/right positions are explicitly stated',
  },
  {
    criteria: 'Post-Export Watermark Cleanup',
    chatgpt: 'No visible corner mark on standard exports',
    gemini: 'Adds bottom-right sparkle mark (clean locally without blur)',
  },
];

const ASPECT_RATIOS = [
  {
    ratio: '1:1',
    platform: 'WhatsApp DP · X · LinkedIn',
    framing: 'Head-and-shoulders crop with generous headroom above hair for circular avatars.',
  },
  {
    ratio: '4:5',
    platform: 'Instagram Feed · Carousel',
    framing: 'Maximum vertical screen footprint on mobile feeds without cropping shoes or forehead.',
  },
  {
    ratio: '3:4',
    platform: 'Editorial Portrait · Couple Keep-Sake',
    framing: 'Balanced waist-up framing ideal for Kanjeevaram sarees, Sheru edits, and Bullet bike portraits.',
  },
  {
    ratio: '9:16',
    platform: 'Instagram Reels · YouTube Shorts · Wallpaper',
    framing: 'Full-body vertical scene with negative sky/ceiling space behind the subject.',
  },
];

const HUB_SHORTCUTS = [
  { label: 'Maharashtrian Couple Look Prompts', href: '/maharashtrian-couple-look-prompt' },
  { label: 'Indian Husband & Wife Prompts', href: '/indian-husband-and-wife-prompt-chatgpt' },
  { label: 'South Indian Kanjeevaram Couple', href: '/south-indian-husband-and-wife-prompt-in-english' },
  { label: 'Pahadi Look Girl & Nath Hub', href: '/pahadi-look-prompt-generator' },
  { label: 'Punjabi Suit & Paranda Prompts', href: '/punjabi-suit-prompt-for-gemini-girl' },
  { label: 'Royal Enfield Bullet Boy Prompts', href: '/trending-bullet-bike-prompt-for-chatgpt' },
  { label: 'Minimalist 1:1 Boy DP Prompts', href: '/trending-minimal-dp-prompt-for-boys-chatgpt' },
  { label: 'Sheru Bhai Viral Edits', href: '/trending-sheru-bhai-ai-photo-editing-prompt' },
  { label: 'Kashmir Snow Pheran Portrait', href: '/kashmir-snow-pheran-realistic-portrait-prompt' },
  { label: 'New Year Rooftop Couple Sparklers', href: '/new-year-couple-rooftop-sparkler-portrait-prompt' },
  { label: 'Makar Sankranti Kite Festival', href: '/makar-sankranti-kite-festival-portrait-prompt' },
  { label: 'Haldi Ceremony Couple Portrait', href: '/haldi-ceremony-yellow-couple-portrait-prompt' },
  { label: '26 January Republic Day Portrait', href: '/republic-day-26-january-portrait-prompt' },
];

export interface GuideFaqItem {
  question: string;
  answer: string;
}

export const FaceLockGuideClient: React.FC<{ faqs: GuideFaqItem[] }> = ({ faqs }) => {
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

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Editorial Hero Header */}
      <header className="space-y-5 border-b border-neutral-200 dark:border-neutral-800 pb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Prompt Engineering Field Guide</span>
          <span aria-hidden="true">·</span>
          <span>Updated December 2026</span>
          <span aria-hidden="true">·</span>
          <span>ChatGPT &amp; Google Gemini</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-950 dark:text-white leading-tight [text-wrap:balance]">
          How to Keep 100% Real Face Match in ChatGPT &amp; Gemini AI Photos
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-neutral-700 dark:text-neutral-300 max-w-3xl">
          Most viral copy-paste prompts fail for one predictable reason: stylized adjectives accidentally overwrite your uploaded facial structure. Use the tested Face-Lock anchor blocks, couple collage method, and camera modifiers below to get clean, natural likeness on the first try.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link
            href="/prompt-editor"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E60023] hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Customize a Prompt in Editor</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/gemini-vs-chatgpt-photo-prompts"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Gemini vs ChatGPT Test</span>
          </Link>
          <Link
            href="/free-gemini-watermark-remover-online"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Open Gemini Watermark Remover</span>
          </Link>
        </div>
      </header>

      {/* Section 1: 5 Root Causes */}
      <section className="space-y-6" aria-labelledby="why-faces-drift">
        <div className="space-y-2 max-w-2xl">
          <h2
            id="why-faces-drift"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            Why AI Changes Your Face (And the Exact Fix)
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Before adjusting prompts, check your reference photo against these five common causes of identity drift.
          </p>
        </div>

        <ol className="divide-y divide-neutral-200 dark:divide-neutral-800 border-y border-neutral-200 dark:border-neutral-800">
          <li className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
            <span className="sm:col-span-4 text-sm font-semibold text-neutral-950 dark:text-white">
              01. Beautification Buzzwords
            </span>
            <p className="sm:col-span-8 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Phrases like <strong className="font-semibold text-neutral-900 dark:text-neutral-200">&ldquo;handsome male model&rdquo;</strong> or <strong className="font-semibold text-neutral-900 dark:text-neutral-200">&ldquo;flawless porcelain skin&rdquo;</strong> pull the output toward generic stock faces. Replace them with <strong className="font-semibold text-neutral-900 dark:text-neutral-200">&ldquo;the exact person from the uploaded photo, natural skin pores&rdquo;</strong>.
            </p>
          </li>
          <li className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
            <span className="sm:col-span-4 text-sm font-semibold text-neutral-950 dark:text-white">
              02. Opaque Sunglasses
            </span>
            <p className="sm:col-span-8 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Image models anchor over half of facial recognition around your eyes and brow bridge. If the prompt demands dark sunglasses, specify <strong className="font-semibold text-neutral-900 dark:text-neutral-200">&ldquo;lightly tinted lenses with eyes faintly visible&rdquo;</strong> or remove glasses entirely.
            </p>
          </li>
          <li className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
            <span className="sm:col-span-4 text-sm font-semibold text-neutral-950 dark:text-white">
              03. Two Separate Couple Uploads
            </span>
            <p className="sm:col-span-8 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Uploading two unlabelled selfies often blends features across both partners. Merging both clear portraits into one side-by-side collage and labeling <strong className="font-semibold text-neutral-900 dark:text-neutral-200">left = husband, right = wife</strong> eliminates face-swapping.
            </p>
          </li>
          <li className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
            <span className="sm:col-span-4 text-sm font-semibold text-neutral-950 dark:text-white">
              04. Extreme Shadow Mismatch
            </span>
            <p className="sm:col-span-8 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Putting a bright outdoor selfie into a pitch-black neon club prompt forces heavy relighting guesswork. Match your reference selfie lighting broadly to the target scene whenever possible.
            </p>
          </li>
          <li className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
            <span className="sm:col-span-4 text-sm font-semibold text-neutral-950 dark:text-white">
              05. Heavy Beauty-Filter Selfies
            </span>
            <p className="sm:col-span-8 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Snapchat or Instagram filters erase jawline depth and eye creases that AI models need. Always start from an unedited front camera photo taken in soft window or outdoor shade.
            </p>
          </li>
        </ol>
      </section>

      {/* Section 2: Copy-Paste Anchor Snippets */}
      <section className="space-y-6" aria-labelledby="face-lock-anchors">
        <div className="space-y-2 max-w-2xl">
          <h2
            id="face-lock-anchors"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            Copy-Paste Face-Lock Anchor Blocks
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Copy any block below and paste it right before or after your main scene prompt inside ChatGPT, Gemini, or our Prompt Editor.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {FACE_LOCK_ANCHORS.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                      {item.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.snippet)}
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
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {item.whenToUse}
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 bg-neutral-50 dark:bg-neutral-950 p-3.5 rounded-xl border border-neutral-200/70 dark:border-neutral-800">
                    {item.snippet}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: ChatGPT vs Gemini Practical Matrix */}
      <section className="space-y-5" aria-labelledby="chatgpt-vs-gemini">
        <div className="space-y-2 max-w-2xl">
          <h2
            id="chatgpt-vs-gemini"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            ChatGPT vs. Gemini for Portrait Edits
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Choosing the right model for each style saves multiple retries and keeps outfit details crisp.
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950">
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 w-[28%]">
                    Portrait Factor
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-950 dark:text-white w-[36%]">
                    ChatGPT Image
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-950 dark:text-white w-[36%]">
                    Google Gemini
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs sm:text-sm">
                {MODEL_COMPARISON.map((row) => (
                  <tr key={row.criteria}>
                    <th scope="row" className="py-3.5 px-5 font-semibold text-neutral-950 dark:text-white align-top">
                      {row.criteria}
                    </th>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300 align-top">
                      {row.chatgpt}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300 align-top">
                      {row.gemini}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: Aspect Ratio Cheat Sheet */}
      <section className="space-y-5" aria-labelledby="aspect-ratio-sheet">
        <div className="space-y-2 max-w-2xl">
          <h2
            id="aspect-ratio-sheet"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            Aspect Ratio &amp; Framing Cheat Sheet
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Pick the exact ratio before generating so Instagram, WhatsApp, or Reels never crop heads or shoes awkwardly.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ASPECT_RATIOS.map((item) => (
            <div
              key={item.ratio}
              className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2"
            >
              <div className="text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
                {item.ratio}
              </div>
              <div className="text-xs font-semibold text-[#E60023] dark:text-red-400">
                {item.platform}
              </div>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {item.framing}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: FAQ Accordion matching Schema */}
      <section className="space-y-5" aria-labelledby="guide-faqs">
        <div className="space-y-1.5 max-w-2xl">
          <h2
            id="guide-faqs"
            className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            Frequently Asked Questions
          </h2>
        </div>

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

      {/* Section 6: Curated Prompt Hubs */}
      <section className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-neutral-950 dark:text-white">
            Tested Portrait Hubs Ready to Copy &amp; Paste
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
            Jump straight into our multi-variation hubs already formatted with Face-Lock instructions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {HUB_SHORTCUTS.map((hub) => (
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
