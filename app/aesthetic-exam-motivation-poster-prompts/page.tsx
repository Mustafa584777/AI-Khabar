import React from 'react';
import { Header } from '@/components/public/Header';
import { Footer } from '@/components/public/Footer';
import { ExamMotivationPosterClient } from '@/components/public/ExamMotivationPosterClient';
import { EXAM_POSTER_FAQS } from './layout';

export const revalidate = 3600;

export default function ExamMotivationPosterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      <Header />
      <main className="flex-1">
        <ExamMotivationPosterClient faqs={EXAM_POSTER_FAQS} />
      </main>
      <Footer />
    </div>
  );
}
