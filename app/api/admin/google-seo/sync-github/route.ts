import { NextRequest, NextResponse } from 'next/server';
import {
  pushFilesToGitHubRepo,
  resolveGitHubSiteRepoConfig,
} from '@/lib/github-assets-server';
import type { Ga4SyncData, GscSyncData } from '@/types/seo-analytics';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const cfg = resolveGitHubSiteRepoConfig();
  const runtimeOAuthClientId =
    process.env.NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID?.trim() ||
    process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ||
    '';
  return NextResponse.json(
    {
      configured: cfg.isConfigured,
      owner: cfg.owner,
      repo: cfg.repo,
      branch: cfg.branch,
      oauthClientId: runtimeOAuthClientId,
      files: [
        'data/gsc-data.json',
        'public/gsc-data.json',
        'data/ga4-data.json',
        'public/ga4-data.json',
      ],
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
    const gscData = (body?.gscData || null) as GscSyncData | null;
    const ga4Data = (body?.ga4Data || null) as Ga4SyncData | null;

    if (!gscData && !ga4Data) {
      return NextResponse.json(
        { success: false, error: 'Provide gscData and/or ga4Data to push to GitHub.' },
        { status: 400 }
      );
    }

    const filesToPush: Array<{ path: string; content: string }> = [];

    if (gscData && typeof gscData.siteUrl === 'string' && gscData.siteUrl.trim()) {
      const gscJson = JSON.stringify(gscData, null, 2);
      filesToPush.push({ path: 'data/gsc-data.json', content: gscJson });
      filesToPush.push({ path: 'public/gsc-data.json', content: gscJson });
    }

    if (ga4Data && typeof ga4Data.propertyId === 'string' && ga4Data.propertyId.trim()) {
      const ga4Json = JSON.stringify(ga4Data, null, 2);
      filesToPush.push({ path: 'data/ga4-data.json', content: ga4Json });
      filesToPush.push({ path: 'public/ga4-data.json', content: ga4Json });
    }

    if (filesToPush.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid GSC or GA4 report payload found to push.' },
        { status: 400 }
      );
    }

    const dateStamp = new Date().toISOString().slice(0, 10);
    const customMsg = typeof body?.message === 'string' ? body.message.trim() : '';
    const commitMessage =
      customMsg ||
      `Sync GSC & GA4 SEO telemetry (${filesToPush.map((f) => f.path).join(', ')}) [${dateStamp}]`;

    const pushResult = await pushFilesToGitHubRepo(filesToPush, commitMessage);

    if (!pushResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: pushResult.error || 'Failed to push GSC/GA4 JSON files to GitHub.',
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
        pushedPaths: filesToPush.map((f) => f.path),
        message: `Synced ${filesToPush.length} files to ${pushResult.repo} (${pushResult.branch})!`,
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
        error: err?.message || 'Failed to push SEO telemetry to GitHub.',
      },
      { status: 500 }
    );
  }
}
