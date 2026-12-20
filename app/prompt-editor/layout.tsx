import type { Metadata } from 'next';

const PAGE_URL = 'https://zeenaprompt.com/prompt-editor';

export const metadata: Metadata = {
  title: 'AI Photo Prompt Editor & Customizer — Refine Face, Outfit & Lighting | Zeena Prompt',
  description:
    'Edit and customize any ChatGPT or Gemini photo prompt in seconds. Swap outfits, backgrounds, lighting, and face-lock rules with instant 1-click copy.',
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'AI Photo Prompt Editor & Customizer | Zeena Prompt',
    description:
      'Customize ChatGPT and Gemini AI portrait prompts online. Adjust clothing, backdrop, camera lens, and identity-lock instructions cleanly.',
    url: PAGE_URL,
    siteName: 'Zeena Prompt',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Photo Prompt Editor & Customizer | Zeena Prompt',
    description:
      'Modify and refine AI photo editing prompts for Gemini, ChatGPT, and Midjourney with zero guesswork.',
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

const promptEditorAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Zeena Prompt AI Photo Prompt Editor',
  url: PAGE_URL,
  applicationCategory: 'DesignApplication',
  operatingSystem: 'All',
  isAccessibleForFree: true,
  description:
    'Interactive AI prompt editor for modifying outfits, lighting, camera settings, and face-preservation instructions on ChatGPT and Gemini photo prompts.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function PromptEditorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(promptEditorAppSchema) }}
      />
      {children}
    </>
  );
}
