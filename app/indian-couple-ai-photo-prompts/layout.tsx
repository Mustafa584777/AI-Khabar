import React from 'react';
import { Metadata } from 'next';
import Script from 'next/script';
import { GuideFaqItem } from '@/components/public/FaceLockGuideClient';

export const COUPLE_HUB_FAQS: GuideFaqItem[] = [
  {
    question: 'Why do AI couple photos blend or swap the two faces?',
    answer:
      'When you write a single vague line like "couple in traditional wear", Gemini and ChatGPT average both uploaded faces together. Always place both people in one side-by-side reference image and explicitly assign "man on the left" and "woman on the right" inside the prompt.',
  },
  {
    question: 'Which works better for Indian wedding couple photos: ChatGPT or Gemini?',
    answer:
      'ChatGPT Image handles side-by-side two-face collages, intricate saree borders, and sherwani embroidery more reliably, while Google Gemini produces more natural outdoor daylight skin texture for casual cafe, street, and winter travel couple portraits.',
  },
  {
    question: 'How do I stop plastic, airbrushed skin on saree and kurta couple edits?',
    answer:
      'Remove buzzwords like "cinematic 8K", "Unreal Engine", or "flawless glowing skin". Replace them with real camera phrasing such as "candid 50mm daylight DSLR photo, visible skin texture, zero retouching".',
  },
  {
    question: 'What aspect ratio should I choose for couple Instagram posts and WhatsApp DP?',
    answer:
      'Use 3:4 or 4:5 for Instagram feed portraits and Stories, or 1:1 square if both partners need to stay centered inside a round WhatsApp or Instagram profile avatar.',
  },
];

export const metadata: Metadata = {
  title: 'Indian Couple AI Photo Prompts (2027) — Wedding, Regional & Candid Face-Lock Hub',
  description:
    'Copy-paste realistic Indian couple AI photo prompts for Gemini & ChatGPT: Maharashtrian, Muslim Nikah, Punjabi, Bengali, South Indian, Haldi, Winter Snow Saree & Retro Polaroid with 2-face lock.',
  keywords: [
    'indian couple ai photo prompt',
    'indian husband and wife prompt chatgpt',
    'gemini couple photo editing prompt',
    'maharashtrian couple look prompt',
    'muslim couple prompt chatgpt',
    'indian wedding couple ai prompt free',
  ],
  alternates: {
    canonical: 'https://zeenaprompt.com/indian-couple-ai-photo-prompts',
  },
  openGraph: {
    title: 'Indian Couple AI Photo Prompts (2027) — Realistic Dual Face-Lock Hub',
    description:
      'Complete directory of realistic Indian couple prompts for ChatGPT & Gemini with side-by-side face-lock formulas and regional saree/kurta looks.',
    url: 'https://zeenaprompt.com/indian-couple-ai-photo-prompts',
    type: 'article',
    siteName: 'Zeena Prompt',
  },
};

export default function IndianCoupleHubLayout({ children }: { children: React.ReactNode }) {
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: 'Indian Couple AI Photo Prompts: Wedding, Regional & Candid Face-Lock Directory',
    description:
      'Curated directory and tested two-person face-lock prompt formulas for realistic Indian couple photography in ChatGPT and Google Gemini.',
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
    mainEntityOfPage: 'https://zeenaprompt.com/indian-couple-ai-photo-prompts',
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: COUPLE_HUB_FAQS.map((faq) => ({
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
        id="couple-hub-article-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <Script
        id="couple-hub-faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {children}
    </>
  );
}
