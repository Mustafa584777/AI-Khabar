import type { Metadata } from 'next';

const PAGE_URL = 'https://zeenaprompt.com/gemini-vs-chatgpt-photo-prompts';

export const metadata: Metadata = {
  title: 'Gemini vs ChatGPT Photo Prompts: Face Match, Skin Texture & Camera Test (2027)',
  description:
    'Honest side-by-side test of Google Gemini vs ChatGPT for realistic Indian portraits, sarees, couple collages & boy DPs. Copy tested camera recipes without plastic skin.',
  keywords: [
    'gemini vs chatgpt photo editing prompt',
    'chatgpt vs gemini ai photo prompt',
    'best ai for realistic indian photo editing',
    'gemini photo prompt vs chatgpt',
    'realistic dslr prompt formula chatgpt gemini',
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'Gemini vs ChatGPT Photo Prompts — Real Likeness & Realism Test',
    description:
      'Side-by-side testing rules, natural camera keyword swaps, and ready-to-copy templates for realistic Gemini and ChatGPT photo prompts.',
    url: PAGE_URL,
    siteName: 'Zeena Prompt',
    type: 'article',
    images: [
      {
        url: 'https://zeenaprompt.com/logo.png',
        width: 512,
        height: 512,
        alt: 'Gemini vs ChatGPT AI Photo Prompts Guide - Zeena Prompt',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gemini vs ChatGPT Photo Prompts (Realism & Face Match Guide)',
    description:
      'Learn which AI wins for sarees, couple collages, boy Instagram DPs & outdoor daylight — plus copy-paste realism prompts.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const COMPARISON_FAQS = [
  {
    question: 'Which gives more realistic natural skin in 2027 — Google Gemini or ChatGPT?',
    answer:
      'Google Gemini typically preserves natural Indian skin undertones and subtle outdoor daylight texture slightly better when prompts use phrases like "50mm natural daylight, visible skin pores, unretouched camera photo". ChatGPT produces sharper fabric detail when the prompt specifies clear garment geometry.',
  },
  {
    question: 'Which model handles husband-wife or couple face lock more accurately?',
    answer:
      'ChatGPT handles side-by-side couple collages ("person on left = husband, person on right = wife") very reliably without blending cheekbones or glasses. Gemini also performs well if both faces look toward the camera in bright, even light.',
  },
  {
    question: 'Why do both Gemini and ChatGPT make my AI portrait look overly polished or fake?',
    answer:
      'Adding terms like "cinematic 8K Unreal Engine", "flawless skin", or "studio rim glow" triggers artificial CGI smoothing on both models. Replacing those words with "35mm everyday snapshot, natural shadows, slight smartphone sensor grain" immediately restores real-camera authenticity.',
  },
  {
    question: 'Do I have to rewrite prompts when switching between ChatGPT and Gemini?',
    answer:
      'Usually no — keep a clear Face-Lock prefix in the first sentence, specify exact attire and lighting in plain English, and state the aspect ratio (3:4, 4:5, or 1:1) at the end. Only avoid Gemini-only opaque filters and clean Gemini corner marks with our local Watermark Remover.',
  },
];

const techArticleSchema = {
  '@context': 'https://schema.org',
  '@type': 'TechArticle',
  headline: 'Gemini vs ChatGPT Photo Prompts: Face Match, Skin Texture & Camera Test (2027)',
  description:
    'Practical side-by-side guide comparing Google Gemini and ChatGPT for realistic portraits, couple collages, saree textiles, and DP framing.',
  url: PAGE_URL,
  datePublished: '2026-12-20T00:00:00.000Z',
  dateModified: '2026-12-20T00:00:00.000Z',
  inLanguage: 'en',
  publisher: {
    '@type': 'Organization',
    name: 'Zeena Prompt',
    logo: {
      '@type': 'ImageObject',
      url: 'https://zeenaprompt.com/logo.png',
    },
  },
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': PAGE_URL,
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: COMPARISON_FAQS.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
};

export default function GeminiVsChatgptLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(techArticleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {children}
    </>
  );
}
