import type { Metadata } from 'next';

const PAGE_URL = 'https://zeenaprompt.com/create';

export const metadata: Metadata = {
  title: 'AI Image to Prompt Generator & Idea Studio | Zeena Prompt',
  description:
    'Extract exact camera, lighting, and outfit prompts from any reference photo or turn simple ideas into ready-to-paste ChatGPT and Gemini photo prompts.',
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'AI Image to Prompt Generator & Idea Studio | Zeena Prompt',
    description:
      'Reverse-engineer any viral photo into a structured ChatGPT or Gemini prompt, or generate custom copy-paste prompts from text ideas.',
    url: PAGE_URL,
    siteName: 'Zeena Prompt',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Image to Prompt Generator & Idea Studio | Zeena Prompt',
    description:
      'Convert reference photos or text ideas into clean ChatGPT and Gemini AI portrait prompts.',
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

const studioAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Zeena Prompt Image-to-Prompt & Idea Generator Studio',
  url: PAGE_URL,
  applicationCategory: 'DesignApplication',
  operatingSystem: 'All',
  isAccessibleForFree: true,
  description:
    'Extract structured AI image generation prompts from reference photos and generate custom ChatGPT and Gemini portrait prompts.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function CreateStudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(studioAppSchema) }}
      />
      {children}
    </>
  );
}
