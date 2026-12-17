import { NextRequest, NextResponse } from 'next/server';
import {
  Ga4DailyPoint,
  Ga4PageRow,
  Ga4SimpleRow,
  Ga4SourceRow,
  Ga4Totals,
  GscDailyPoint,
  GscDimensionRow,
  GscMetricTotals,
  GscPageRow,
  GscQueryRow,
  GscSitemapEntry,
  SeoAnalyticsSnapshot,
} from '@/types/seo-analytics';
import { getServiceAccountAccessToken } from '@/lib/google-service-account';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

function formatDateYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function roundNum(val: number, decimals = 2): number {
  if (!Number.isFinite(val)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function sumGscRows(rows: GscDailyPoint[]): GscMetricTotals {
  if (!rows.length) {
    return { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  }
  let clicks = 0;
  let impressions = 0;
  let weightedPos = 0;
  for (const r of rows) {
    clicks += r.clicks;
    impressions += r.impressions;
    weightedPos += r.position * Math.max(r.impressions, 1);
  }
  const totalWeight = rows.reduce((acc, r) => acc + Math.max(r.impressions, 1), 0);
  const ctr = impressions > 0 ? roundNum((clicks / impressions) * 100, 2) : 0;
  const position = totalWeight > 0 ? roundNum(weightedPos / totalWeight, 2) : 0;
  return { clicks, impressions, ctr, position };
}

async function queryGsc(
  siteUrl: string,
  accessToken: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; rows: any[]; error?: string }> {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
    siteUrl
  )}/searchAnalytics/query`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      rows: [],
      error: data?.error?.message || `Search Console error (${res.status})`,
    };
  }

  return {
    ok: true,
    status: res.status,
    rows: Array.isArray(data?.rows) ? data.rows : [],
  };
}

async function runGa4Report(
  propertyId: string,
  accessToken: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; rows: any[]; error?: string }> {
  const cleanId = propertyId.replace(/^properties\//, '').trim();
  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
    cleanId
  )}:runReport`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      rows: [],
      error: data?.error?.message || `GA4 Data API error (${res.status})`,
    };
  }

  return {
    ok: true,
    status: res.status,
    rows: Array.isArray(data?.rows) ? data.rows : [],
  };
}

function metricFloat(row: any, index: number): number {
  const raw = row?.metricValues?.[index]?.value;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function metricInt(row: any, index: number): number {
  return Math.round(metricFloat(row, index));
}

function dimVal(row: any, index: number): string {
  return String(row?.dimensionValues?.[index]?.value ?? '');
}

function normalizeGa4Date(raw: string): string {
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  }
  return raw;
}

export async function POST(req: NextRequest) {
  let accessToken = extractBearerToken(req);
  if (!accessToken) {
    try {
      accessToken = await getServiceAccountAccessToken();
    } catch (err: any) {
      return NextResponse.json(
        { success: false, error: err?.message || 'Google Service Account authentication failed.' },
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
    const body = await req.json().catch(() => ({}));
    const siteUrl = typeof body?.siteUrl === 'string' ? body.siteUrl.trim() : '';
    const ga4PropertyId =
      typeof body?.ga4PropertyId === 'string' ? body.ga4PropertyId.replace(/^properties\//, '').trim() : '';
    const ga4PropertyName =
      typeof body?.ga4PropertyName === 'string' ? body.ga4PropertyName.trim() : undefined;

    if (!siteUrl) {
      return NextResponse.json(
        { success: false, error: 'Search Console siteUrl is required.' },
        { status: 400 }
      );
    }

    const rawDays = Number(body?.days);
    const days = Number.isFinite(rawDays) ? Math.min(180, Math.max(7, Math.round(rawDays))) : 90;

    const now = new Date();
    const endDateObj = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const startDateObj = new Date(endDateObj.getTime() - (days - 1) * 86400000);
    const startDate = formatDateYmd(startDateObj);
    const endDate = formatDateYmd(endDateObj);

    const [
      dailyRes,
      queriesRes,
      pagesRes,
      countriesRes,
      devicesRes,
      appearanceRes,
      sitemapsRes,
    ] = await Promise.all([
      queryGsc(siteUrl, accessToken, {
        startDate,
        endDate,
        dimensions: ['date'],
        rowLimit: 500,
        dataState: 'all',
      }),
      queryGsc(siteUrl, accessToken, {
        startDate,
        endDate,
        dimensions: ['query'],
        rowLimit: 1000,
        dataState: 'all',
      }),
      queryGsc(siteUrl, accessToken, {
        startDate,
        endDate,
        dimensions: ['page'],
        rowLimit: 1000,
        dataState: 'all',
      }),
      queryGsc(siteUrl, accessToken, {
        startDate,
        endDate,
        dimensions: ['country'],
        rowLimit: 100,
        dataState: 'all',
      }),
      queryGsc(siteUrl, accessToken, {
        startDate,
        endDate,
        dimensions: ['device'],
        rowLimit: 10,
        dataState: 'all',
      }),
      queryGsc(siteUrl, accessToken, {
        startDate,
        endDate,
        dimensions: ['searchAppearance'],
        rowLimit: 25,
        dataState: 'all',
      }),
      fetch(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
          signal: AbortSignal.timeout(12000),
        }
      )
        .then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }))
        .catch(() => ({ ok: false, status: 500, data: {} })),
    ]);

    if (
      dailyRes.status === 401 ||
      queriesRes.status === 401 ||
      pagesRes.status === 401
    ) {
      return NextResponse.json(
        { success: false, error: 'Google OAuth token expired. Please sign in again.' },
        { status: 401 }
      );
    }

    if (!dailyRes.ok && !queriesRes.ok) {
      return NextResponse.json(
        {
          success: false,
          error: dailyRes.error || queriesRes.error || 'Failed to fetch Search Console data.',
        },
        { status: dailyRes.status >= 400 ? dailyRes.status : 500 }
      );
    }

    const dailyChart: GscDailyPoint[] = dailyRes.rows
      .map((r: any) => ({
        date: String(r?.keys?.[0] || ''),
        clicks: Math.round(Number(r?.clicks || 0)),
        impressions: Math.round(Number(r?.impressions || 0)),
        ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
        position: roundNum(Number(r?.position || 0), 2),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const topQueries: GscQueryRow[] = queriesRes.rows.map((r: any) => ({
      query: String(r?.keys?.[0] || ''),
      clicks: Math.round(Number(r?.clicks || 0)),
      impressions: Math.round(Number(r?.impressions || 0)),
      ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
      position: roundNum(Number(r?.position || 0), 2),
    }));

    const topPages: GscPageRow[] = pagesRes.rows.map((r: any) => ({
      page: String(r?.keys?.[0] || ''),
      clicks: Math.round(Number(r?.clicks || 0)),
      impressions: Math.round(Number(r?.impressions || 0)),
      ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
      position: roundNum(Number(r?.position || 0), 2),
    }));

    const mapDimension = (rows: any[]): GscDimensionRow[] =>
      rows.map((r: any) => ({
        key: String(r?.keys?.[0] || ''),
        clicks: Math.round(Number(r?.clicks || 0)),
        impressions: Math.round(Number(r?.impressions || 0)),
        ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
        position: roundNum(Number(r?.position || 0), 2),
      }));

    const sitemaps: GscSitemapEntry[] = Array.isArray(sitemapsRes.data?.sitemap)
      ? sitemapsRes.data.sitemap.map((s: any) => ({
          path: String(s?.path || ''),
          lastSubmitted: s?.lastSubmitted ? String(s.lastSubmitted) : undefined,
          isPending: Boolean(s?.isPending),
          isSitemapsIndex: Boolean(s?.isSitemapsIndex),
          lastDownloaded: s?.lastDownloaded ? String(s.lastDownloaded) : undefined,
          warnings: s?.warnings !== undefined ? String(s.warnings) : undefined,
          errors: s?.errors !== undefined ? String(s.errors) : undefined,
          contents: Array.isArray(s?.contents) ? s.contents : undefined,
        }))
      : [];

    const gscTotals = sumGscRows(dailyChart);
    const recent7 = dailyChart.slice(-7);
    const prev7 = dailyChart.slice(-14, -7);
    const recent7dTotals = sumGscRows(recent7);
    const previous7dTotals = sumGscRows(prev7);

    // Fetch GA4 reports if a GA4 Property ID was selected
    let ga4Payload: SeoAnalyticsSnapshot['ga4'] = null;
    let ga4Error: string | undefined;
    const warnings: string[] = [];

    if (ga4PropertyId) {
      const ga4DateRange = [{ startDate, endDate }];
      const [
        ga4TotalsRes,
        ga4DailyRes,
        ga4PagesRes,
        ga4SourcesRes,
        ga4CountriesRes,
        ga4DevicesRes,
      ] = await Promise.all([
        runGa4Report(ga4PropertyId, accessToken, {
          dateRanges: ga4DateRange,
          metrics: [
            { name: 'activeUsers' },
            { name: 'newUsers' },
            { name: 'sessions' },
            { name: 'screenPageViews' },
            { name: 'engagementRate' },
            { name: 'averageSessionDuration' },
            { name: 'bounceRate' },
          ],
        }),
        runGa4Report(ga4PropertyId, accessToken, {
          dateRanges: ga4DateRange,
          dimensions: [{ name: 'date' }],
          metrics: [
            { name: 'activeUsers' },
            { name: 'newUsers' },
            { name: 'sessions' },
            { name: 'screenPageViews' },
            { name: 'engagementRate' },
            { name: 'averageSessionDuration' },
            { name: 'bounceRate' },
          ],
          orderBys: [{ dimension: { dimensionName: 'date' } }],
          limit: 500,
        }),
        runGa4Report(ga4PropertyId, accessToken, {
          dateRanges: ga4DateRange,
          dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }],
          metrics: [
            { name: 'screenPageViews' },
            { name: 'activeUsers' },
            { name: 'sessions' },
            { name: 'engagementRate' },
            { name: 'averageSessionDuration' },
          ],
          orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
          limit: 250,
        }),
        runGa4Report(ga4PropertyId, accessToken, {
          dateRanges: ga4DateRange,
          dimensions: [
            { name: 'sessionDefaultChannelGroup' },
            { name: 'sessionSourceMedium' },
          ],
          metrics: [
            { name: 'sessions' },
            { name: 'activeUsers' },
            { name: 'engagementRate' },
            { name: 'screenPageViews' },
          ],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
          limit: 50,
        }),
        runGa4Report(ga4PropertyId, accessToken, {
          dateRanges: ga4DateRange,
          dimensions: [{ name: 'country' }],
          metrics: [
            { name: 'sessions' },
            { name: 'activeUsers' },
            { name: 'screenPageViews' },
          ],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
          limit: 50,
        }),
        runGa4Report(ga4PropertyId, accessToken, {
          dateRanges: ga4DateRange,
          dimensions: [{ name: 'deviceCategory' }],
          metrics: [
            { name: 'sessions' },
            { name: 'activeUsers' },
            { name: 'screenPageViews' },
          ],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
          limit: 10,
        }),
      ]);

      if (ga4TotalsRes.status === 401 || ga4DailyRes.status === 401) {
        return NextResponse.json(
          { success: false, error: 'Google Analytics session expired. Please sign in again.' },
          { status: 401 }
        );
      }

      if (!ga4TotalsRes.ok && !ga4DailyRes.ok) {
        ga4Error = ga4TotalsRes.error || ga4DailyRes.error || 'Failed to fetch GA4 data.';
        warnings.push(`GA4: ${ga4Error}`);
      } else {
        const totalRow = ga4TotalsRes.rows[0];
        const totals: Ga4Totals = {
          activeUsers: totalRow ? metricInt(totalRow, 0) : 0,
          newUsers: totalRow ? metricInt(totalRow, 1) : 0,
          sessions: totalRow ? metricInt(totalRow, 2) : 0,
          screenPageViews: totalRow ? metricInt(totalRow, 3) : 0,
          engagementRate: totalRow ? roundNum(metricFloat(totalRow, 4) * 100, 2) : 0,
          averageSessionDuration: totalRow ? roundNum(metricFloat(totalRow, 5), 1) : 0,
          bounceRate: totalRow ? roundNum(metricFloat(totalRow, 6) * 100, 2) : 0,
        };

        const ga4DailyChart: Ga4DailyPoint[] = ga4DailyRes.rows
          .map((r: any) => ({
            date: normalizeGa4Date(dimVal(r, 0)),
            activeUsers: metricInt(r, 0),
            newUsers: metricInt(r, 1),
            sessions: metricInt(r, 2),
            screenPageViews: metricInt(r, 3),
            engagementRate: roundNum(metricFloat(r, 4) * 100, 2),
            averageSessionDuration: roundNum(metricFloat(r, 5), 1),
            bounceRate: roundNum(metricFloat(r, 6) * 100, 2),
          }))
          .sort((a, b) => a.date.localeCompare(b.date));

        const ga4TopPages: Ga4PageRow[] = ga4PagesRes.rows.map((r: any) => ({
          pagePath: dimVal(r, 0),
          pageTitle: dimVal(r, 1),
          screenPageViews: metricInt(r, 0),
          activeUsers: metricInt(r, 1),
          sessions: metricInt(r, 2),
          engagementRate: roundNum(metricFloat(r, 3) * 100, 2),
          averageSessionDuration: roundNum(metricFloat(r, 4), 1),
        }));

        const trafficSources: Ga4SourceRow[] = ga4SourcesRes.rows.map((r: any) => ({
          channelGroup: dimVal(r, 0),
          sourceMedium: dimVal(r, 1),
          sessions: metricInt(r, 0),
          activeUsers: metricInt(r, 1),
          engagementRate: roundNum(metricFloat(r, 2) * 100, 2),
          screenPageViews: metricInt(r, 3),
        }));

        const ga4Countries: Ga4SimpleRow[] = ga4CountriesRes.rows.map((r: any) => ({
          key: dimVal(r, 0),
          sessions: metricInt(r, 0),
          activeUsers: metricInt(r, 1),
          screenPageViews: metricInt(r, 2),
        }));

        const ga4Devices: Ga4SimpleRow[] = ga4DevicesRes.rows.map((r: any) => ({
          key: dimVal(r, 0),
          sessions: metricInt(r, 0),
          activeUsers: metricInt(r, 1),
          screenPageViews: metricInt(r, 2),
        }));

        ga4Payload = {
          totals,
          dailyChart: ga4DailyChart,
          topPages: ga4TopPages,
          trafficSources,
          countries: ga4Countries,
          devices: ga4Devices,
        };
      }
    }

    // Compute deterministic SEO opportunity lists strictly from fetched data
    const zeroClickHighImpressionQueries = topQueries
      .filter((q) => q.clicks === 0 && q.impressions >= 20)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 50);

    const strikingDistanceQueries = topQueries
      .filter((q) => q.position >= 4 && q.position <= 20 && q.impressions >= 15)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 50);

    const lowCtrTopPages = topPages
      .filter((p) => p.impressions >= 50 && p.ctr < 2.5)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 50);

    const snapshot: SeoAnalyticsSnapshot = {
      schemaVersion: 1,
      generatedAt: new Date().toISOString(),
      siteUrl,
      ...(ga4PropertyId ? { ga4PropertyId } : {}),
      ...(ga4PropertyName ? { ga4PropertyName } : {}),
      dateRange: {
        startDate,
        endDate,
        days,
      },
      gsc: {
        totals: gscTotals,
        recent7dTotals,
        previous7dTotals,
        dailyChart,
        topQueries,
        topPages,
        countries: mapDimension(countriesRes.rows),
        devices: mapDimension(devicesRes.rows),
        searchAppearance: mapDimension(appearanceRes.rows),
        sitemaps,
      },
      ga4: ga4Payload,
      ...(ga4Error ? { ga4Error } : {}),
      insights: {
        zeroClickHighImpressionQueries,
        strikingDistanceQueries,
        lowCtrTopPages,
      },
    };

    return NextResponse.json(
      {
        success: true,
        snapshot,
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
        error: err?.message || 'Failed to fetch live Search Console & Analytics telemetry',
      },
      { status: 500 }
    );
  }
}
