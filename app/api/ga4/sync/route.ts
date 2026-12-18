import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { resolveGitHubSiteRepoConfig } from '@/lib/github-assets-server';
import type { Ga4SyncData } from '@/types/seo-analytics';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function readLocalGa4Json(): Ga4SyncData | null {
  try {
    const dataPath = path.join(process.cwd(), 'data', 'ga4-data.json');
    if (fs.existsSync(/*turbopackIgnore: true*/ dataPath)) {
      const parsed = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ dataPath, 'utf-8'));
      if (parsed && typeof parsed.propertyId === 'string') return parsed as Ga4SyncData;
    }
  } catch {}
  try {
    const publicPath = path.join(process.cwd(), 'public', 'ga4-data.json');
    if (fs.existsSync(/*turbopackIgnore: true*/ publicPath)) {
      const parsed = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ publicPath, 'utf-8'));
      if (parsed && typeof parsed.propertyId === 'string') return parsed as Ga4SyncData;
    }
  } catch {}
  return null;
}

async function readGitHubGa4Json(): Promise<Ga4SyncData | null> {
  const cfg = resolveGitHubSiteRepoConfig();
  if (!cfg.owner || !cfg.repo) return null;

  if (cfg.token) {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/data/ga4-data.json?ref=${encodeURIComponent(
          cfg.branch
        )}`,
        {
          headers: {
            Authorization: `Bearer ${cfg.token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'ZeenaPrompt-Admin',
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        const meta = await res.json().catch(() => null);
        if (meta && typeof meta.content === 'string' && meta.content.length > 0) {
          const decoded = Buffer.from(meta.content.replace(/\n/g, ''), 'base64').toString('utf-8');
          const parsed = JSON.parse(decoded);
          if (parsed && typeof parsed.propertyId === 'string') return parsed as Ga4SyncData;
        }
        if (meta && typeof meta.download_url === 'string') {
          const dlRes = await fetch(meta.download_url, {
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
          });
          if (dlRes.ok) {
            const parsed = await dlRes.json().catch(() => null);
            if (parsed && typeof parsed.propertyId === 'string') return parsed as Ga4SyncData;
          }
        }
      }
    } catch {
      // Fall back
    }
  }

  return null;
}

export async function GET() {
  const local = readLocalGa4Json();
  const data = local || (await readGitHubGa4Json());

  return NextResponse.json(
    {
      success: true,
      data,
      source: local ? 'local' : data ? 'github' : null,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Ga4SyncData | null;
    if (!body || typeof body.propertyId !== 'string' || !body.propertyId.trim()) {
      return NextResponse.json(
        { success: false, error: 'Invalid GA4 payload: propertyId is required.' },
        { status: 400 }
      );
    }

    const payload: Ga4SyncData = {
      ...body,
      syncedAt: body.syncedAt || new Date().toISOString(),
    };
    const serialized = JSON.stringify(payload, null, 2);

    let diskWritten = false;
    try {
      const dataDir = path.join(process.cwd(), 'data');
      const publicDir = path.join(process.cwd(), 'public');
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
      if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'ga4-data.json'), serialized, 'utf-8');
      fs.writeFileSync(path.join(publicDir, 'ga4-data.json'), serialized, 'utf-8');
      diskWritten = true;
    } catch {
      // Cloudflare Workers runtime has read-only filesystem; permanent storage goes to GitHub
    }

    return NextResponse.json(
      {
        success: true,
        diskWritten,
        data: payload,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to save GA4 data.' },
      { status: 500 }
    );
  }
}
