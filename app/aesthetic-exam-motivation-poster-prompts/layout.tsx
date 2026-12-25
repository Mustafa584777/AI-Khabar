import React from 'react';
import { Metadata } from 'next';
import Script from 'next/script';
import { GuideFaqItem } from '@/components/public/FaceLockGuideClient';

export const EXAM_POSTER_FAQS: GuideFaqItem[] = [
  {
    question: 'How do I keep my exact face unchanged in an exam motivation poster prompt?',
    answer:
      'Upload a clear, well-lit front portrait first, then keep this exact lock phrase at the start of the prompt: "Use the exact face identity, hair, eyebrows, and jawline from the uploaded reference photo with zero face drift—replace only the outfit and study-room setting."',
  },
  {
    question: 'Which AI tool spells poster quotes more cleanly: ChatGPT or Gemini?',
    answer:
      'ChatGPT Image is usually more consistent with short uppercase wall-poster quotes (2–4 words like "ONE MORE CHAPTER" or "DISCIPLINE BEATS MOOD"). Google Gemini captures warmer lamp light, film grain, and natural skin texture—so keep quotes brief and verify every letter before printing.',
  },
  {
    question: 'What aspect ratio should I use for study room prints vs phone lockscreens?',
    answer:
      'Use 3:4 for A4/A3 desk wall prints and framed posters so typography sits cleanly above the subject. Switch to 9:16 for mobile lockscreens and Instagram Stories, or 16:9 for laptop study wallpapers.',
  },
  {
    question: 'Can I also generate a weekly study timetable inside an AI image prompt?',
    answer:
      'AI image models frequently misspell subject names, duplicate days, or scramble time slots. Print your AI motivation poster for the wall, and build an accurate, editable weekly schedule separately using a dedicated timetable maker.',
  },
];

export const metadata: Metadata = {
  title: 'Aesthetic Exam Motivation Poster Prompts (2027) — Copy-Paste for ChatGPT & Gemini',
  description:
    'Copy-paste aesthetic exam motivation poster AI prompts for boys and girls: late-night desk lamp, sunlit window, noir library & rainy study room posters with exact face lock.',
  keywords: [
    'exam motivation poster prompt',
    'study motivation poster ai prompt',
    'aesthetic study poster prompts',
    'chatgpt exam motivation prompt',
    'gemini study poster prompt',
    'study room wall poster ai',
    'student motivation wallpaper prompt',
    'aesthetic study setup prompt',
  ],
  alternates: {
    canonical: 'https://zeenaprompt.com/aesthetic-exam-motivation-poster-prompts',
  },
  openGraph: {
    title: 'Aesthetic Exam Motivation Poster Prompts — ChatGPT & Gemini Hub',
    description:
      '4 print-ready study motivation poster prompts with exact face lock for boys and girls, plus quote swap ideas and print aspect ratio specs.',
    url: 'https://zeenaprompt.com/aesthetic-exam-motivation-poster-prompts',
    type: 'article',
    siteName: 'Zeena Prompt',
    images: [
      {
        url: 'https://zeenaprompt.com/images/prompts/exam-motivation-poster-desk-lamp-boy.jpg',
        width: 900,
        height: 1200,
        alt: 'Late-night study desk lamp exam motivation poster reading Discipline Beats Mood',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aesthetic Exam Motivation Poster Prompts — ChatGPT & Gemini',
    description:
      'Copy-paste study motivation wall poster prompts with face lock for boys and girls.',
    images: ['https://zeenaprompt.com/images/prompts/exam-motivation-poster-desk-lamp-boy.jpg'],
  },
};

export default function ExamMotivationPosterLayout({ children }: { children: React.ReactNode }) {
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: 'Aesthetic Exam Motivation Poster AI Prompts for ChatGPT & Gemini',
    description:
      'Curated copy-paste exam motivation poster prompts for students with face-lock guidance, print ratios, quote swaps, and study planning workflow.',
    datePublished: '2026-12-24T00:00:00.000Z',
    dateModified: new Date().toISOString(),
    image: 'https://zeenaprompt.com/images/prompts/exam-motivation-poster-desk-lamp-boy.jpg',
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
    mainEntityOfPage: 'https://zeenaprompt.com/aesthetic-exam-motivation-poster-prompts',
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: EXAM_POSTER_FAQS.map((faq) => ({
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
        id="exam-poster-article-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Script
        id="exam-poster-faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {children}
    </>
  );
}
