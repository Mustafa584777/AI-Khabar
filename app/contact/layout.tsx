import type { Metadata } from 'next';

const PAGE_URL = 'https://zeenaprompt.com/contact';

export const metadata: Metadata = {
  title: 'Contact Us | Trending Copy Paste Photo Prompts',
  description:
    'Reach the Zeena Prompt editorial team for prompt curation requests, copyright questions, partnership inquiries, or technical support.',
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'Contact Us | Zeena Prompt',
    description:
      'Get in touch with the Zeena Prompt team for feedback, prompt requests, and technical inquiries.',
    url: PAGE_URL,
    type: 'website',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
