import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy | Trending Copy Paste Photo Prompts',
  description: 'Cancellation and refund policy for Zeena Prompt (zeenaprompt.com).',
  alternates: {
    canonical: 'https://zeenaprompt.com/cancellation-refund',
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

export default function CancellationRefundLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
