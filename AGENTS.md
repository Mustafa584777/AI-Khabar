# Project Instructions

## Analytics & Tracking (Strict Rule)
- **Do NOT remove Google Analytics (`gtag.js`) with ID `G-Y6H3B2LY6D`** (or legacy `G-28QHB2KNZC`) from `app/layout.tsx` or any HTML/layout template. It must remain permanently active across all pages.
- **Do NOT remove Google Site Verification meta tag** (`uh9o8y5P0cVpFtJIJXovv8RSzxSxcRkOYLK6ZthiZDg`) from `app/layout.tsx` or any HTML/layout template. It must remain permanently active across all pages.
- **Do NOT remove `public/ads.txt`** (`google.com, pub-6096089814528631, DIRECT, f08c47fec0942fa0`).

## Cloudflare Deployment (Strict Rule)
- **Target Runtime**: This app is deployed on **Cloudflare Workers** using `@opennextjs/cloudflare` (`npm run build:cf`) and `wrangler.jsonc` (`nodejs_compat`). Every backend/frontend update must remain compatible with Cloudflare Workers, not just Vercel/Node.
- **No Persistent Runtime Disk**: Cloudflare Workers do not have a persistent writable local filesystem (`data/*.json` writes on disk are non-persistent/read-only at runtime). Keep permanent data updates via GitHub API / external DBs / browser cache, with local JSON read-only fallback.
- **Worker-Safe Dependencies & APIs**: Avoid Node-only native binaries at runtime, heavy background processes, or APIs incompatible with `nodejs_compat` and Worker CPU/bundle limits.
- **Lockfiles Always Synced**: Whenever `package.json` changes, keep both `bun.lock` (including Linux x64 optional native binaries like `lightningcss-linux-x64-gnu` and `@tailwindcss/oxide-linux-x64-gnu`) and `package-lock.json` completely synced and verified with `bun install --frozen-lockfile`.
