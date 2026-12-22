import React from 'react';
import { Header } from '@/components/public/Header';
import { Footer } from '@/components/public/Footer';
import { ProductPhotographyHubClient } from '@/components/public/ProductPhotographyHubClient';
import { PRODUCT_HUB_FAQS } from './layout';

export const revalidate = 3600;

export default function ProductPhotographyHubPage() {
  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      <Header />
      <main className="flex-1">
        <ProductPhotographyHubClient faqs={PRODUCT_HUB_FAQS} />
      </main>
      <Footer />
    </div>
  );
}
