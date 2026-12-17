import { NextRequest, NextResponse } from 'next/server';
import { Ga4PropertyEntry, GscSiteEntry } from '@/types/seo-analytics';
import { getServiceAccountAccessToken } from '@/lib/google-service-account';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

export async function GET(req: NextRequest) {
  let accessToken = extractBearerToken(req);
  let authSource: 'oauth' | 'service-account' = 'oauth';

  if (!accessToken) {
    try {
      const saToken = await getServiceAccountAccessToken();
      if (saToken) {
        accessToken = saToken;
        authSource = 'service-account';
      }
    } catch (err: any) {
      return NextResponse.json(
        {
          success: false,
          error: err?.message || 'Service Account authentication failed.',
        },
        { status: 500 }
      );
    }
  }

  if (!accessToken) {
    return NextResponse.json(
      { success: false, error: 'Missing Google access token. Please sign in with Google.' },
      { status: 401 }
    );
  }

  try {
    const [gscRes, ga4Res] = await Promise.all([
      fetch('https://www.googleapis.com/webmasters/v3/sites', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      }),
      fetch('https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      }),
    ]);

    if (gscRes.status === 401 && ga4Res.status === 401) {
      return NextResponse.json(
        {
          success: false,
          error: 'Google session expired or invalid. Please sign in with Google again.',
        },
        { status: 401 }
      );
    }

    const gscJson = await gscRes.json().catch(() => ({}));
    const ga4Json = await ga4Res.json().catch(() => ({}));

    if (gscRes.status === 401) {
      return NextResponse.json(
        { success: false, error: 'Google Search Console authorization expired. Please sign in again.' },
        { status: 401 }
      );
    }

    const sites: GscSiteEntry[] = Array.isArray(gscJson?.siteEntry)
      ? gscJson.siteEntry
          .filter((entry: any) => entry?.siteUrl)
          .map((entry: any) => ({
            siteUrl: String(entry.siteUrl),
            permissionLevel: String(entry.permissionLevel || 'siteRestrictedUser'),
          }))
      : [];

    const ga4Properties: Ga4PropertyEntry[] = [];
    if (Array.isArray(ga4Json?.accountSummaries)) {
      for (const account of ga4Json.accountSummaries) {
        const accountName = String(account?.displayName || account?.account || 'GA4 Account');
        const summaries = Array.isArray(account?.propertySummaries) ? account.propertySummaries : [];
        for (const prop of summaries) {
          const rawProp = String(prop?.property || '');
          const propertyId = rawProp.replace(/^properties\//, '').trim();
          if (!propertyId) continue;
          ga4Properties.push({
            propertyId,
            displayName: String(prop?.displayName || `Property ${propertyId}`),
            accountName,
          });
        }
      }
    }

    const warnings: string[] = [];
    if (!gscRes.ok) {
      warnings.push(
        `Search Console: ${gscJson?.error?.message || `HTTP ${gscRes.status}`}`
      );
    }
    if (!ga4Res.ok) {
      warnings.push(
        `Google Analytics Admin: ${ga4Json?.error?.message || `HTTP ${ga4Res.status}`}`
      );
    }

    return NextResponse.json(
      {
        success: true,
        authSource,
        sites,
        ga4Properties,
        warnings,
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
        error: err?.message || 'Failed to discover Search Console & Analytics properties',
      },
      { status: 500 }
    );
  }
}
