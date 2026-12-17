import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  pushFilesToGitHubRepo,
  resolveGitHubSiteRepoConfig,
} from '@/lib/github-assets-server';
import { SeoAnalyticsSnapshot } from '@/types/seo-analytics';
import { getServiceAccountStatus } from '@/lib/google-service-account';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const SNAPSHOT_REPO_PATH = 'data/seo-analytics-snapshot.json';

function extractSnapshotSummary(snapshot: SeoAnalyticsSnapshot | null) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  return {
    generatedAt: snapshot.generatedAt,
    siteUrl: snapshot.siteUrl,
    ga4PropertyId: snapshot.ga4PropertyId || null,
    ga4PropertyName: snapshot.ga4PropertyName || null,
    dateRange: snapshot.dateRange,
    gscTotals: snapshot.gsc?.totals || null,
    queriesCount: Array.isArray(snapshot.gsc?.topQueries) ? snapshot.gsc.topQueries.length : 0,
    pagesCount: Array.isArray(snapshot.gsc?.topPages) ? snapshot.gsc.topPages.length : 0,
    ga4Totals: snapshot.ga4?.totals || null,
  };
}

export async function GET() {
  const cfg = resolveGitHubSiteRepoConfig();
  let remoteSnapshot: SeoAnalyticsSnapshot | null = null;
  let source: 'github' | 'local' | null = null;

  if (cfg.token && cfg.owner && cfg.repo) {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${SNAPSHOT_REPO_PATH}?ref=${encodeURIComponent(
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
          if (parsed && parsed.schemaVersion === 1) {
            remoteSnapshot = parsed;
            source = 'github';
          }
        } else if (meta && typeof meta.download_url === 'string') {
          const dlRes = await fetch(meta.download_url, {
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
          });
          if (dlRes.ok) {
            const parsed = await dlRes.json().catch(() => null);
            if (parsed && parsed.schemaVersion === 1) {
              remoteSnapshot = parsed;
              source = 'github';
            }
          }
        }
      }
    } catch {
      // Fall back below
    }
  }

  if (!remoteSnapshot) {
    try {
      const localPath = path.join(process.cwd(), 'data', 'seo-analytics-snapshot.json');
      if (fs.existsSync(localPath)) {
        const raw = fs.readFileSync(localPath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schemaVersion === 1) {
          remoteSnapshot = parsed;
          source = 'local';
        }
      }
    } catch {
      // Local disk fallback unavailable in Workers or file doesn't exist yet
    }
  }

  const serviceAccount = getServiceAccountStatus();

  return NextResponse.json(
    {
      configured: cfg.isConfigured,
      owner: cfg.owner,
      repo: cfg.repo,
      branch: cfg.branch,
      snapshotPath: SNAPSHOT_REPO_PATH,
      source,
      serviceAccount,
      existingSummary: extractSnapshotSummary(remoteSnapshot),
      existingSnapshot: remoteSnapshot,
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
    const body = await req.json().catch(() => ({}));
    const snapshot = body?.snapshot as SeoAnalyticsSnapshot | undefined;

    if (
      !snapshot ||
      snapshot.schemaVersion !== 1 ||
      typeof snapshot.siteUrl !== 'string' ||
      !snapshot.siteUrl.trim() ||
      !snapshot.gsc
    ) {
      return NextResponse.json(
        { success: false, error: 'Invalid SEO analytics snapshot payload.' },
        { status: 400 }
      );
    }

    const serialized = JSON.stringify(snapshot, null, 2);
    const dateStamp = (snapshot.generatedAt || new Date().toISOString()).slice(0, 10);
    const commitMessage =
      typeof body?.message === 'string' && body.message.trim()
        ? body.message.trim()
        : `Update ${SNAPSHOT_REPO_PATH} (${snapshot.siteUrl}, ${dateStamp})`;

    const pushResult = await pushFilesToGitHubRepo(
      [
        {
          path: SNAPSHOT_REPO_PATH,
          content: serialized,
        },
      ],
      commitMessage
    );

    if (!pushResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: pushResult.error || 'Failed to push SEO analytics snapshot to GitHub.',
          repo: pushResult.repo,
          branch: pushResult.branch,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        commitSha: pushResult.commitSha,
        repo: pushResult.repo,
        branch: pushResult.branch,
        path: SNAPSHOT_REPO_PATH,
        message: `Pushed live GSC + GA4 snapshot (${dateStamp}) to ${pushResult.repo} (${pushResult.branch})!`,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Failed to sync SEO analytics snapshot to GitHub.',
      },
      { status: 500 }
    );
  }
}
