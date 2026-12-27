import type { Metadata } from 'next';

const PAGE_URL = 'https://zeenaprompt.com/terms';

export const metadata: Metadata = {
  title: 'Terms and Conditions | Trending Copy Paste Photo Prompts',
  description:
    'Read the Terms and Conditions governing access to prompts, packs, subscriptions, and AI creator tools on Zeena Prompt (zeenaprompt.com).',
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'Terms and Conditions | Zeena Prompt',
    description: 'Terms and Conditions for Zeena Prompt copy-paste AI prompt directory.',
    url: PAGE_URL,
    type: 'website',
  },
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
