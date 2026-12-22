import React from 'react';
import { Metadata } from 'next';
import Script from 'next/script';
import { GuideFaqItem } from '@/components/public/FaceLockGuideClient';

export const PRODUCT_HUB_FAQS: GuideFaqItem[] = [
  {
    question: 'How do I stop Gemini, Nano Banana, or ChatGPT from altering my product label text?',
    answer:
      'Upload a sharp, evenly lit smartphone photo of your real product first, then include the exact lock clause: "Preserve the exact product shape, color, packaging proportions, logo spelling, and label typography from the uploaded reference image—do not redraw, translate, or blur any text."',
  },
  {
    question: 'Can I use AI-generated product photos for Amazon main listing images?',
    answer:
      'Yes, provided the main slot keeps a pure white background (RGB 255, 255, 255) with zero extra props, badges, or text overlays and preserves your true product color. Reserve lifestyle flat-lays, stone podiums, and window shadow shots for secondary gallery images, A+ content, Shopify, and Instagram.',
  },
  {
    question: 'Which model is best for product photography prompts: Gemini, Nano Banana Pro, or ChatGPT?',
    answer:
      'Nano Banana and Google Gemini excel at matching real-world sunlight, water droplets, and natural contact shadows around an uploaded product cutout. ChatGPT Image gives tighter control on multi-item flat-lay spacing, symmetrical cosmetics layouts, and crisp white-background packshots.',
  },
  {
    question: 'What background surfaces look most authentic for jewellery and skincare?',
    answer:
      'Matte beige travertine marble, unpolished sand-beige limestone podiums, charcoal slate blocks, and folded raw ivory linen outperform glossy mirrors or neon gradients because they produce realistic soft shadows and keep buyer attention on the product itself.',
  },
];

export const metadata: Metadata = {
  title: 'AI Product Photography Prompts (2027) — Gemini, Nano Banana & ChatGPT Hub',
  description:
    'Copy-paste commercial AI product photography prompts for Gemini, Nano Banana Pro & ChatGPT: jewellery, perfume, skincare, apparel flat-lay & Amazon pure-white packshots with exact label text lock.',
  keywords: [
    'product photography prompt',
    'ai prompts for product photography',
    'gemini prompt for product photography',
    'nano banana product photography prompt',
    'chatgpt product photography prompt',
    'jewellery product photography prompt',
    'studio product photography prompt',
    'ecommerce product photography prompts',
  ],
  alternates: {
    canonical: 'https://zeenaprompt.com/ai-product-photography-prompts',
  },
  openGraph: {
    title: 'AI Product Photography Prompts — Commercial Label-Lock Hub',
    description:
      'Free copy-paste product photography prompts for Amazon, Meesho, Shopify & Instagram sellers using Gemini, Nano Banana & ChatGPT.',
    url: 'https://zeenaprompt.com/ai-product-photography-prompts',
    type: 'article',
    siteName: 'Zeena Prompt',
  },
};

export default function ProductPhotographyHubLayout({ children }: { children: React.ReactNode }) {
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: 'AI Product Photography Prompts: Gemini, Nano Banana & ChatGPT E-Commerce Guide',
    description:
      'Commercial product photography prompt library with label-lock instructions, marketplace compliance rules, and ready templates for jewellery, perfume, skincare, and apparel.',
    datePublished: '2026-12-22T00:00:00.000Z',
    dateModified: new Date().toISOString(),
    author: {
      '@type': 'Organization',
      name: 'Zeena Prompt',
      url: 'https://zeenaprompt.com',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Zeena Prompt',
      url: 'https://zeenaprompt.com',
    },
    mainEntityOfPage: 'https://zeenaprompt.com/ai-product-photography-prompts',
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: PRODUCT_HUB_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <Script
        id="product-hub-article-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Script
        id="product-hub-faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {children}
    </>
  );
}
