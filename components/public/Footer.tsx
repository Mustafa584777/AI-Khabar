'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { startRouteNavigation } from '@/lib/navigation';

export const Footer = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { categories, categoryPostCounts, setSelectedCategory, setSelectedSort, setSearchQuery } = useApp();

  const handleCategoryClick = (catName: string) => {
    setSelectedCategory(catName);
    setSelectedSort('random');
    setSearchQuery('');

    if (pathname === '/') {
      // Smoothly scroll up from footer to categories filter bar / prompt grid
      const el = document.getElementById('categories-filter-bar') || document.getElementById('prompts-grid-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 380, behavior: 'smooth' });
      }
    } else {
      const targetUrl = `/?category=${encodeURIComponent(catName)}`;
      startRouteNavigation(targetUrl, `Loading ${catName} Prompts...`);
      router.push(targetUrl);
    }
  };

  return (
    <footer className="mt-20 border-t border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-50 dark:bg-neutral-950 text-neutral-600 dark:text-neutral-400 text-xs pb-24 sm:pb-12 [content-visibility:auto] [contain-intrinsic-size:auto_650px]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center space-y-10">
        
        {/* Brand Header */}
        <div className="space-y-3 flex flex-col items-center">
          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-full overflow-hidden shadow-sm border border-[#E60023]/30 bg-white dark:bg-neutral-900 flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="Zeena Prompt"
                width={48}
                height={48}
                unoptimized
                className="w-full h-full object-cover"
                priority
              />
            </div>
            <span className="font-black text-xl sm:text-2xl text-neutral-900 dark:text-white tracking-tight">
              Zeena Prompt
            </span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            The premier library for high-fidelity AI photo editing prompts. Optimized for Gemini, ChatGPT, and Midjourney.
          </p>
        </div>

        {/* Quick Links / Grid Sections */}
        <div className="space-y-8 pt-4 border-t border-neutral-200 dark:border-neutral-800/80">
          <h4 className="font-bold text-neutral-900 dark:text-neutral-200 uppercase tracking-widest text-[11px]">
            Quick Links & Directory
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center sm:text-left">
            {/* Top Categories */}
            <div className="space-y-3">
              <h5 className="font-bold text-xs text-neutral-900 dark:text-white uppercase tracking-wider">
                Top Categories
              </h5>
              <ul className="space-y-1.5">
                {categories
                  .filter((cat) => (categoryPostCounts[cat.name.toLowerCase().trim()] || 0) >= 5)
                  .map((cat) => (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => handleCategoryClick(cat.name)}
                        className="group flex items-center justify-center sm:justify-start gap-2 w-full text-left py-1.5 px-2.5 -mx-2 rounded-xl hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 hover:text-[#E60023] dark:hover:text-white transition-all text-xs font-semibold cursor-pointer active:scale-95 text-neutral-600 dark:text-neutral-400"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 group-hover:bg-[#E60023] transition-colors shrink-0" />
                        <span>{cat.name}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>

            {/* Tools */}
            <div className="space-y-3">
              <h5 className="font-bold text-xs text-neutral-900 dark:text-white uppercase tracking-wider">
                AI Tools
              </h5>
              <ul className="space-y-2">
                <li>
                  <Link href="/create" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    AI Studio (Image to Prompt)
                  </Link>
                </li>
                <li>
                  <Link href="/create" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Idea to Prompt Generator
                  </Link>
                </li>
                <li>
                  <Link href="/prompt-editor" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    AI Prompt Editor
                  </Link>
                </li>
                <li>
                  <Link href="/ai-face-consistency-guide" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Face-Lock &amp; Prompt Guide
                  </Link>
                </li>
                <li>
                  <Link href="/gemini-vs-chatgpt-photo-prompts" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Gemini vs ChatGPT Test
                  </Link>
                </li>
                <li>
                  <Link href="/indian-couple-ai-photo-prompts" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Indian Couple Prompt Hub
                  </Link>
                </li>
                <li>
                  <Link href="/ai-product-photography-prompts" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Product Photography Prompts
                  </Link>
                </li>
                <li>
                  <Link href="/aesthetic-exam-motivation-poster-prompts" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Exam Motivation Poster Prompts
                  </Link>
                </li>
                <li>
                  <Link href="/free-gemini-watermark-remover-online" className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Free Gemini Watermark Remover Online
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Creator Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Pricing & Credits
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal & Company */}
            <div className="space-y-3">
              <h5 className="font-bold text-xs text-neutral-900 dark:text-white uppercase tracking-wider">
                Company & Policies
              </h5>
              <ul className="space-y-2">
                <li>
                  <Link href="/about" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Pricing Page
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Terms and Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/disclaimer" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Disclaimer
                  </Link>
                </li>
                <li>
                  <Link href="/cancellation-refund" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Cancellation and Refund
                  </Link>
                </li>
                <li>
                  <Link href="/affiliate-disclosure" prefetch={false} className="hover:text-[#E60023] dark:hover:text-white transition-colors text-xs font-medium">
                    Affiliate Disclosure
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Copyright Line */}
        <div className="pt-8 border-t border-neutral-200 dark:border-neutral-800/80 text-center">
          <p className="text-xs font-semibold text-neutral-500">
            © 2026 Zeena Prompt. All rights reserved.
          </p>
        </div>

      </div>
    </footer>
  );
};
