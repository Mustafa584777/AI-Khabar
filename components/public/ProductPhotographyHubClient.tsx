'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, Copy } from 'lucide-react';
import { playCopySound } from '@/lib/copy-sound';
import type { GuideFaqItem } from './FaceLockGuideClient';

type ProductGroup = 'All' | 'Jewellery' | 'Perfume' | 'Skincare' | 'Apparel';

interface ProductDirectoryCard {
  title: string;
  href: string;
  group: Exclude<ProductGroup, 'All'>;
  bestFor: string;
  image: string;
  alt: string;
  summary: string;
}

const PRODUCT_DIRECTORY: ProductDirectoryCard[] = [
  {
    title: 'Jewellery Product Photography Prompts',
    href: '/jewellery-product-photography-prompt',
    group: 'Jewellery',
    bestFor: 'Gemini · Nano Banana · ChatGPT',
    image: '/images/prompts/jewellery-product-photography-prompt.jpg',
    alt: 'Antique gold kundan choker necklace and jhumkas on raw travertine marble in morning window light',
    summary: 'Travertine marble flat-lay, dark slate luxury macro, and Amazon pure-white packshot prompts with metal reflection control.',
  },
  {
    title: 'Perfume Bottle Product Photography Prompts',
    href: '/perfume-bottle-product-photography-prompt',
    group: 'Perfume',
    bestFor: 'Nano Banana Pro · Gemini',
    image: '/images/prompts/perfume-bottle-product-photography-prompt.jpg',
    alt: 'Minimalist amber glass perfume bottle on dark charcoal slate with condensation droplets',
    summary: 'Wet charcoal slate backlight, botanical mist editorial, and crisp retail white podium templates preserving exact bottle labels.',
  },
  {
    title: 'Skincare & Serum Product Photography Prompts',
    href: '/skincare-serum-product-photography-prompt',
    group: 'Skincare',
    bestFor: 'Gemini · ChatGPT',
    image: '/images/prompts/skincare-serum-product-photography-prompt.jpg',
    alt: 'Frosted glass dropper serum bottle on warm limestone podium surrounded by subtle water ripples',
    summary: 'Limestone podium water ripples, crisp morning bathroom shadow shots, and clean Amazon clinical white-background prompts.',
  },
  {
    title: 'Clothing & Apparel Flat-Lay Prompts',
    href: '/clothing-ecommerce-flat-lay-product-photography-prompt',
    group: 'Apparel',
    bestFor: 'ChatGPT · Gemini',
    image: '/images/prompts/clothing-ecommerce-flat-lay-product-photography-prompt.jpg',
    alt: 'Folded sage-olive linen shirt flat-lay with leather watch and tortoiseshell sunglasses on off-white cotton',
    summary: 'Top-down woven cotton flat-lay, ghost-mannequin studio prep, and Instagram carousel prop layouts with authentic weave texture.',
  },
];

const MASTER_TEMPLATES = [
  {
    id: 'nano-banana-lock',
    title: 'Nano Banana / Gemini Reference Label-Lock Formula',
    meta: 'Works with uploaded phone photo · 1:1 or 3:4',
    prompt:
      'Use the uploaded product photo strictly as the exclusive reference—preserve the exact bottle/item geometry, color accuracy, packaging proportions, logo spelling, and label typography completely unchanged. Place the product centered on a raw matte beige travertine stone surface beside one subtle organic prop. Soft morning window sunlight from the upper left casting natural grounded contact shadows, shot on 50mm DSLR lens, zero plastic gloss, zero added text, aspect ratio 1:1.',
  },
  {
    id: 'amazon-white-bg',
    title: 'Amazon & Flipkart Pure-White Main Listing Packshot',
    meta: 'Compliant RGB 255,255,255 background · Zero props',
    prompt:
      'Place the exact product from the uploaded reference image centered cleanly on a pure seamless solid white background (RGB 255,255,255). Keep exact brand logo, spelling, colors, stitching, and material finish untouched. Even diffused studio packshot lighting, sharp edge-to-edge focus, subtle realistic soft contact shadow directly beneath the product base, zero props, zero text badges, zero watermarks, commercial catalog style, aspect ratio 1:1.',
  },
];

const PLATFORM_SPECS = [
  {
    platform: 'Amazon Main Listing',
    background: 'Pure White (RGB 255,255,255)',
    props: 'None allowed',
    ratio: '1:1 (1600×1600+)',
  },
  {
    platform: 'Meesho / Flipkart Cards',
    background: 'Clean pastel, light linen, or warm stone',
    props: 'Minimal (1–2 matching props)',
    ratio: '1:1 or 3:4',
  },
  {
    platform: 'Shopify / D2C Hero',
    background: 'Travertine, slate, or sunlit plaster wall',
    props: 'Ingredients, cedar sprig, water ripple',
    ratio: '4:5 or 16:9',
  },
  {
    platform: 'Instagram Ads / Reels Cover',
    background: 'Architectural window shadows & depth',
    props: 'Lifestyle context, fabric folds',
    ratio: '4:5 or 9:16',
  },
];

export const ProductPhotographyHubClient: React.FC<{ faqs: GuideFaqItem[] }> = ({ faqs }) => {
  const [activeGroup, setActiveGroup] = useState<ProductGroup>('All');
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
      ? PRODUCT_DIRECTORY
      : PRODUCT_DIRECTORY.filter((item) => item.group === activeGroup);

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Header */}
      <header className="space-y-5 border-b border-neutral-200 dark:border-neutral-800 pb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Commercial Prompt Lab</span>
          <span aria-hidden="true">·</span>
          <span>Gemini, Nano Banana &amp; ChatGPT</span>
          <span aria-hidden="true">·</span>
          <span>Updated December 2026</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-950 dark:text-white leading-tight [text-wrap:balance]">
          AI Product Photography Prompts for E-Commerce &amp; D2C Sellers
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-neutral-700 dark:text-neutral-300 max-w-3xl">
          Turn plain smartphone photos into crisp studio shots for Amazon, Meesho, Shopify, and Instagram—while keeping exact product shape, color, and label typography untouched across Google Gemini, Nano Banana Pro, and ChatGPT Image.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <a
            href="#product-collections"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E60023] hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Browse Commercial Sets</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <Link
            href="/gemini-vs-chatgpt-photo-prompts"
            prefetch={false}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-900 dark:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Gemini vs ChatGPT Comparison</span>
          </Link>
        </div>
      </header>

      {/* Section 1: Master Label-Lock Formulas */}
      <section className="space-y-5" aria-labelledby="label-lock-formulas">
        <div className="space-y-1.5 max-w-2xl">
          <h2
            id="label-lock-formulas"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            01. Ready Label-Lock &amp; White-Background Formulas
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Upload a clean photo of your actual product first, then paste either universal formula below to avoid distorted logos or invented text.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {MASTER_TEMPLATES.map((tpl) => {
            const isCopied = copiedId === tpl.id;
            return (
              <div
                key={tpl.id}
                className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                        {tpl.title}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {tpl.meta}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(tpl.id, tpl.prompt)}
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
                    {tpl.prompt}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Filterable Product Collections */}
      <section className="space-y-6" aria-labelledby="product-collections">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h2
              id="product-collections"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
            >
              02. Browse Product Photography Prompt Sets
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Each set includes Amazon white-background, lifestyle editorial, and Nano Banana label-lock variations.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 self-start">
            {(['All', 'Jewellery', 'Perfume', 'Skincare', 'Apparel'] as const).map((group) => (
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {visibleItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="group rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                <img
                  src={item.image}
                  alt={item.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-1.5">
                    <span>{item.group}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.bestFor}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white group-hover:text-[#E60023] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#E60023] inline-flex items-center gap-1 pt-1">
                  <span>Open 3 Variations</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* New 4-in-1 Commercial Pack Callout */}
        <Link
          href="/ecommerce-product-photography-prompts-pack"
          className="group rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-5"
        >
          <div className="grid grid-cols-2 gap-1.5 w-full sm:w-44 shrink-0">
            {[
              {
                src: '/images/prompts/luxury-watch-macro-product-photography-prompt.jpg',
                alt: 'Luxury watch macro studio product shot',
              },
              {
                src: '/images/prompts/sneaker-floating-studio-product-photography-prompt.jpg',
                alt: 'Floating sneaker studio product shot',
              },
              {
                src: '/images/prompts/wireless-earbuds-gadget-product-photography-prompt.jpg',
                alt: 'Wireless earbuds concrete pedestal product shot',
              },
              {
                src: '/images/prompts/cold-brew-coffee-bottle-product-photography-prompt.jpg',
                alt: 'Cold brew coffee bottle splash product shot',
              },
            ].map((thumb) => (
              <div
                key={thumb.src}
                className="aspect-square rounded-lg overflow-hidden bg-neutral-200 dark:bg-neutral-800"
              >
                <img
                  src={thumb.src}
                  alt={thumb.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                />
              </div>
            ))}
          </div>
          <div className="flex-1 space-y-2">
            <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-1.5">
              <span>Free 4-in-1 Pack</span>
              <span aria-hidden="true">·</span>
              <span>Gemini · Nano Banana · ChatGPT</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white group-hover:text-[#E60023] transition-colors">
              Watches, Sneakers, Tech &amp; Beverage Product Photography Pack
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl">
              Expand beyond jewellery, perfume, skincare, and apparel with 4 label-locked commercial prompts: dark velvet watch macro, floating sneaker cyclorama, concrete-pedestal wireless earbuds, and cold brew coffee splash.
            </p>
            <div className="text-xs font-semibold text-[#E60023] inline-flex items-center gap-1 pt-0.5">
              <span>Open Free 4-Prompt Pack</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </Link>
      </section>

      {/* Section 3: Marketplace Image Rules Table */}
      <section className="space-y-5" aria-labelledby="marketplace-specs">
        <div className="space-y-1.5 max-w-2xl">
          <h2
            id="marketplace-specs"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white"
          >
            03. Marketplace Image Specs Cheat Sheet
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Match your prompt background and aspect ratio to the platform before uploading so listings stay approved.
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950">
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Marketplace
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Recommended Background
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Props Allowed
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    Aspect Ratio
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs sm:text-sm">
                {PLATFORM_SPECS.map((row) => (
                  <tr key={row.platform}>
                    <td className="py-3.5 px-5 font-semibold text-neutral-950 dark:text-white">
                      {row.platform}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300">
                      {row.background}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300">
                      {row.props}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-700 dark:text-neutral-300 tabular-nums">
                      {row.ratio}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: FAQs */}
      <section className="space-y-5" aria-labelledby="product-hub-faqs">
        <h2
          id="product-hub-faqs"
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
    </article>
  );
};
