import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingExcludes: {
    '*': ['./public/assets/**', './public/images/prompts/**'],
  },
  reactStrictMode: true,
  compress: true,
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
            value: 'public, max-age=0, must-revalidate, s-maxage=60, stale-while-revalidate=300',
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
        destination: '/trending-minimal-dp-prompt-for-boys-chatgpt',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt-2-2',
        destination: '/trending-minimal-dp-prompt-for-boys-chatgpt',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt-2-2-2',
        destination: '/trending-minimal-dp-prompt-for-boys-chatgpt',
        permanent: true,
      },
      {
        source: '/trending-minimal-dp-prompt-for-boys-chatgpt-2-2-2-2',
        destination: '/trending-minimal-dp-prompt-for-boys-chatgpt',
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
