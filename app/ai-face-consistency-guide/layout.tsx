import type { Metadata } from 'next';

const PAGE_URL = 'https://zeenaprompt.com/ai-face-consistency-guide';

export const metadata: Metadata = {
  title: 'How to Keep 100% Real Face Match in ChatGPT & Gemini AI Photos (2027 Guide)',
  description:
    'Fix face distortion, plastic skin, and couple face-swaps in ChatGPT and Gemini AI portraits. Copy tested Face-Lock anchor snippets, lighting rules, and aspect ratio settings.',
  keywords: [
    'how to keep same face in chatgpt photo editing',
    'gemini ai face match prompt',
    'fix face change in chatgpt image',
    'ai portrait face consistency guide',
    'couple ai photo face lock prompt',
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'How to Keep 100% Real Face Match in ChatGPT & Gemini AI Photos',
    description:
      'Practical field guide with copy-paste Face-Lock anchor blocks, ChatGPT vs Gemini testing matrix, and framing cheat sheets for authentic AI portraits.',
    url: PAGE_URL,
    siteName: 'Zeena Prompt',
    type: 'article',
    images: [
      {
        url: 'https://zeenaprompt.com/logo.png',
        width: 512,
        height: 512,
        alt: 'AI Face Consistency & Prompt Engineering Guide - Zeena Prompt',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Keep 100% Real Face Match in ChatGPT & Gemini AI Photos',
    description:
      'Tested Face-Lock prompt blocks, lighting fixes, and dual-face collage tricks for realistic AI portraits.',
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

export const GUIDE_FAQS = [
  {
    question: 'Why does ChatGPT or Gemini change my face even when I upload a clear selfie?',
    answer:
      'Most face drift happens because style buzzwords like "8k Unreal Engine render", "model-like features", or heavy sunglasses override your facial geometry. Placing an explicit Face-Lock Anchor at the very first sentence and replacing glossy render tags with natural camera terms like "unretouched smartphone photograph, visible skin pores" fixes most distortion.',
  },
  {
    question: 'How do I keep both faces accurate in a husband and wife or couple AI photo?',
    answer:
      'Never upload two separate selfies and hope the model guesses who goes where. Combine both front-facing portraits into a single side-by-side 2-photo collage first, then write "person on left of reference collage is husband, person on right is wife — keep both exact faces unchanged".',
  },
  {
    question: 'Which is better for Indian skin tones and traditional sarees — ChatGPT or Gemini?',
    answer:
      'Gemini excels at natural outdoor Indian daylight, warm skin undertones, and candid smartphone texture, while ChatGPT often captures intricate embroidery, complex couple poses, and uploaded stats/poster layouts more reliably. Testing your Face-Lock Anchor across both takes less than 30 seconds.',
  },
  {
    question: 'How can I remove the corner watermark from Gemini AI photos without blurring details?',
    answer:
      'You can erase the bottom-right Gemini sparkle cleanly in under 3 seconds inside your browser using the Free Gemini Watermark Remover Online tool on Zeena Prompt with zero cloud uploads.',
  },
];

const techArticleSchema = {
  '@context': 'https://schema.org',
  '@type': 'TechArticle',
  headline: 'How to Keep 100% Real Face Match in ChatGPT & Gemini AI Photos (2027 Guide)',
  description:
    'Field-tested guide covering Face-Lock anchor blocks, couple collage anchoring, ChatGPT vs Gemini portrait comparison, and aspect ratio framing.',
  url: PAGE_URL,
  datePublished: '2026-12-19T00:00:00.000Z',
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
  mainEntity: GUIDE_FAQS.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
};

export default function FaceConsistencyGuideLayout({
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
