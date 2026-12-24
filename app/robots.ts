import type { MetadataRoute } from 'next';

export const revalidate = false;

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://zeenaprompt.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/create',
          '/prompt-editor',
          '/prompt-editor/',
          '/about',
          '/contact',
          '/privacy-policy',
          '/disclaimer',
          '/terms',
          '/_next/static/',
          '/images/',
          '/*.png$',
          '/*.jpg$',
          '/*.jpeg$',
          '/*.webp$',
          '/*.svg$',
          '/*.ico$',
          '/*.mp4$',
          '/*.webm$',
        ],
        disallow: [
          '/admin',
          '/admin/',
          '/cms-login',
          '/cms-login/',
          '/api/',
          '/auth',
          '/auth/',
          '/go',
          '/go/',
          '/blog',
          '/blog/',
          '/blog/how-to-use-photo-prompts',
          '/blog/best-camera-settings-for-ai-photography',
          '/blog/top-10-ai-prompting-mistakes-to-avoid',
          '/blog/flux-vs-midjourney-prompting-guide',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
