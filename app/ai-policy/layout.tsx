import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Policy | Trending Copy Paste Photo Prompts',
  description: 'Responsible AI generation and content standards for Zeena Prompt (zeenaprompt.com).',
  alternates: {
    canonical: 'https://zeenaprompt.com/ai-policy',
  },
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

export default function AiPolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
