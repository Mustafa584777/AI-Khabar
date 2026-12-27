import type { Metadata } from 'next';

const PAGE_URL = 'https://zeenaprompt.com/about';

export const metadata: Metadata = {
  title: 'About Us | Trending Copy Paste Photo Prompts',
  description:
    'Learn about Zeena Prompt—our copy-paste AI photo prompt library, Image-to-Prompt studio tools, and editorial prompt testing standards for Gemini, ChatGPT, and Midjourney.',
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'About Zeena Prompt | Trending Copy Paste Photo Prompts',
    description:
      'Copy-paste AI photo prompts, Prompt Editor, and browser-based creative utilities built for Gemini, ChatGPT, and Midjourney creators.',
    url: PAGE_URL,
    type: 'website',
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
