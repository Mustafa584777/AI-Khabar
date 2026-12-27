import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CMS Login | Zeenaprompt',
  description: 'Restricted editorial CMS sign-in.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function CMSLoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
