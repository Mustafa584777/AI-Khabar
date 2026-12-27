import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingExcludes: {
    '*': ['./public/assets/**', './public/images/prompts/**'],
  },
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  turbopack: {},
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    unoptimized: true,
    contentDispositionType: 'inline',
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'plus.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'image.pollinations.ai',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'pollinations.ai',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.jsdelivr.net',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'ui-avatars.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'unavatar.io',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.gravatar.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'gravatar.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  transpilePackages: ['motion'],
  experimental: {
    optimizePackageImports: ['lucide-react', 'motion'],
    staleTimes: {
      dynamic: 0,
      static: 300,
    },
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(sitemap.xml|robots.txt)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
          },
          {
            key: 'CDN-Cache-Control',
            value: 'public, max-age=3600, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/(favicon.ico|logo.png|ads.txt|manifest.webmanifest)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=60, s-maxage=600, stale-while-revalidate=3600',
          },
          {
            key: 'CDN-Cache-Control',
            value: 'public, max-age=600, stale-while-revalidate=3600',
          },
        ],
      },
      {
        source: '/(dashboard|cms-login|admin|auth)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/(admin|cms-login|auth|go|blog)',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow, noarchive',
          },
          {
            key: 'Cache-Control',
            value: 'private, no-store, no-cache, must-revalidate',
          },
        ],
      },
      {
        source: '/(admin|cms-login|api|auth|go|blog)/:path*',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow, noarchive',
          },
          {
            key: 'Cache-Control',
            value: 'private, no-store, no-cache, must-revalidate',
          },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.zeenaprompt.com',
          },
        ],
        destination: 'https://zeenaprompt.com/:path*',
        permanent: true,
      },
      {
        source: '/prompt/:slug*',
        destination: '/:slug*',
        permanent: true,
      },
      {
        source: '/girl-in-kurti-birthday-collage-prompt',
        destination: '/indian-girl-birthday-cake-saree-prompt',
        permanent: true,
      },
      {
        source: '/golden-hour-mountain-balcony-portrait',
        destination: '/pahadi-look-prompt-generator',
        permanent: true,
      },
      {
        source: '/ethereal-garden-editorial-portrait',
        destination: '/',
        permanent: true,
      },
      {
        source: '/maharashtrian-couple-look-prompt-online',
        destination: '/maharashtrian-couple-look-prompt',
        permanent: true,
      },
      {
        source: '/king-of-curses-sukuna-dark-fantasy-anime-cosplay-portrait',
        destination: '/sukuna-prompt-for-chatgpt',
        permanent: true,
      },
      {
        source: '/gemini-pahadi-look-prompt-for-girl',
        destination: '/prompt-for-pahadi-look-for-girl',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt-2',
        destination: '/instagram-dp-stylish-boy-cafe-street-portrait-prompt',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt-2-2',
        destination: '/instagram-dp-stylish-boy-cafe-street-portrait-prompt',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt-2-2-2',
        destination: '/instagram-dp-stylish-boy-cafe-street-portrait-prompt',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt-2-2-2-2',
        destination: '/instagram-dp-stylish-boy-cafe-street-portrait-prompt',
        permanent: true,
      },
      {
        source: '/mirror-selfie-prompt-gemini',
        destination: '/trending-mirror-selfie-prompt-instagram',
        permanent: true,
      },
      {
        source: '/minimalist-chic-mirror-selfie-portrait',
        destination: '/trending-mirror-selfie-prompt-instagram',
        permanent: true,
      },
      {
        source: '/warm-vanity-mirror-selfie-portrait',
        destination: '/trending-mirror-selfie-prompt-instagram',
        permanent: true,
      },
      {
        source: '/cinematic-noir-mirror-selfie-portrait',
        destination: '/trending-mirror-selfie-prompt-instagram',
        permanent: true,
      },
      {
        source: '/indian-wedding-prompt-for-gemini',
        destination: '/indian-couple-wedding-prompt-for-gemini-ai-free',
        permanent: true,
      },
      {
        source: '/traditional-wedding-prompt-for-gemini',
        destination: '/indian-couple-wedding-prompt-for-gemini-ai-free',
        permanent: true,
      },
      {
        source: '/gemini-wedding-photo-prompt-generator-free',
        destination: '/indian-couple-wedding-prompt-for-gemini-ai-free',
        permanent: true,
      },
      {
        source: '/indian-wedding-couple-prompts-free',
        destination: '/indian-couple-wedding-prompt-for-gemini-ai-free',
        permanent: true,
      },
      {
        source: '/chatgpt-indian-wedding-photo-prompt',
        destination: '/indian-couple-wedding-prompt-for-gemini-ai-free',
        permanent: true,
      },
      {
        source: '/indian-girl-in-saare-gemini-prompt',
        destination: '/indian-girl-in-saree-chatgpt-prompt',
        permanent: true,
      },
      {
        source: '/royal-enfield-bike-prompt',
        destination: '/royal-enfield-bullet-bike-boy-attitude-prompt',
        permanent: true,
      },
      {
        source: '/trending-bullet-bike-prompt-for-chatgpt',
        destination: '/royal-enfield-bullet-bike-boy-attitude-prompt',
        permanent: true,
      },
      {
        source: '/new-royal-enfield-bike-trend-prompt-ai-photo',
        destination: '/royal-enfield-bullet-bike-boy-attitude-prompt',
        permanent: true,
      },
      {
        source: '/trending-bike-prompt-for-boy',
        destination: '/trending-viral-bike-poster-photo-prompt-for-boy',
        permanent: true,
      },
      {
        source: '/new-bike-trend-prompt',
        destination: '/trending-viral-bike-poster-photo-prompt-for-boy',
        permanent: true,
      },
      {
        source: '/biker-chic-adventure-portrait',
        destination: '/trending-viral-bike-poster-photo-prompt-for-boy',
        permanent: true,
      },
      {
        source: '/urban-lifestyle-professional-rider-portrait',
        destination: '/trending-viral-bike-poster-photo-prompt-for-boy',
        permanent: true,
      },
      {
        source: '/boy-aesthetic-photo-prompt-for-gemini',
        destination: '/prompt-seen-gemini-boy',
        permanent: true,
      },
      {
        source: '/stylish-portrait-prompt-for-boys',
        destination: '/prompt-seen-gemini-boy',
        permanent: true,
      },
      {
        source: '/trending-boy-prompt-for-gemini',
        destination: '/prompt-seen-gemini-boy',
        permanent: true,
      },
      {
        source: '/minimalist-street-style-prompt-for-boy',
        destination: '/prompt-seen-gemini-boy',
        permanent: true,
      },
      {
        source: '/minimalist-dp-prompt-for-boy-chatgpt',
        destination: '/instagram-dp-stylish-boy-cafe-street-portrait-prompt',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt',
        destination: '/instagram-dp-stylish-boy-cafe-street-portrait-prompt',
        permanent: true,
      },
      {
        source: '/gemini-ai-photo-prompt-copy-paste-for-girl',
        destination: '/trending-girl-prompt-for-instagram',
        permanent: true,
      },
      {
        source: '/gemini-dp-prompt-for-girls',
        destination: '/trending-girl-prompt-for-instagram',
        permanent: true,
      },
      {
        source: '/trending-girl-prompt-for-chatgpt',
        destination: '/trending-girl-prompt-for-instagram',
        permanent: true,
      },
      {
        source: '/pahadi-look-for-girls-gemini-prompt',
        destination: '/prompt-for-pahadi-look-for-girl',
        permanent: true,
      },
      {
        source: '/muslim-wedding-prompt-for-gemini',
        destination: '/muslim-couple-prompt-chatgpt',
        permanent: true,
      },
      {
        source: '/best-marathi-look-prompt-for-chatgpt-for-girls-free',
        destination: '/maharashtrian-couple-look-prompt',
        permanent: true,
      },
      {
        source: '/punjabi-look-prompt-for-girl',
        destination: '/punjabi-suit-prompt-for-gemini-girl',
        permanent: true,
      },
      {
        source: '/ryomen-sukuna-prompt-for-chatgpt-and-gemini',
        destination: '/sukuna-prompt-for-chatgpt',
        permanent: true,
      },
      {
        source: '/gojo-mirror-selfie-prompt',
        destination: '/gojo-image-prompt',
        permanent: true,
      },
      {
        source: '/hyper-realistic-kakashi-hatake-lightning-blade-portrait',
        destination: '/kakashi-hatake-prompt-naruto',
        permanent: true,
      },
      {
        source: '/coastal-melancholy-cinematic-portrait-photography',
        destination: '/gemini-beach-photo-prompt',
        permanent: true,
      },
      {
        source: '/trending-black-and-white-prompt-with-sunglasses',
        destination: '/greyscale-gemini-prompt-for-boys',
        permanent: true,
      },
      {
        source: '/romantic-couple-golden-hour-portrait',
        destination: '/couple-prompt-for-chatgpt',
        permanent: true,
      },
      {
        source: '/gemini-trending-couple-prompt-for-stylish-look',
        destination: '/couple-prompt-for-chatgpt',
        permanent: true,
      },
      {
        source: '/golden-hour-serenity-portrait',
        destination: '/golden-hour-editorial-portrait',
        permanent: true,
      },
      {
        source: '/cinematic-golden-hour-portrait-in-art-gallery',
        destination: '/golden-hour-editorial-portrait',
        permanent: true,
      },
      {
        source: '/serene-mountain-solitude-portrait',
        destination: '/cinematic-mountain-portrait-photography',
        permanent: true,
      },
      {
        source: '/casual-urban-guy-with-blue-sports-car-portrait',
        destination: '/luxury-lifestyle-portrait-the-modern-professional',
        permanent: true,
      },
      {
        source: '/car-selfie-gemini-prompt',
        destination: '/luxury-lifestyle-portrait-the-modern-professional',
        permanent: true,
      },
    ];
  },
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
