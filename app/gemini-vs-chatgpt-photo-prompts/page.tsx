import React from 'react';
import { Header } from '@/components/public/Header';
import { Footer } from '@/components/public/Footer';
import { BottomNav } from '@/components/public/BottomNav';
import { GeminiVsChatgptGuideClient } from '@/components/public/GeminiVsChatgptGuideClient';
import { COMPARISON_FAQS } from './layout';

export default function GeminiVsChatgptGuidePage() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans transition-colors flex flex-col pb-20 sm:pb-8">
      <Header />
      <main className="flex-1 w-full" id="gemini-vs-chatgpt-guide-main">
        <GeminiVsChatgptGuideClient faqs={COMPARISON_FAQS} />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
