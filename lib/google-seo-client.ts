import type {
  CrawlAuditItem,
  CrawlAuditSummary,
  Ga4DateRow,
  Ga4PageRow,
  Ga4PropertyEntry,
  Ga4SimpleRow,
  Ga4SourceRow,
  Ga4SyncData,
  Ga4Totals,
  GscDateRow,
  GscDimensionRow,
  GscPageRow,
  GscQueryRow,
  GscSiteEntry,
  GscSitemapEntry,
  GscSyncData,
  SeoRangePreset,
} from '@/types/seo-analytics';

export const SEO_RANGE_PRESETS: Array<{
  id: SeoRangePreset;
  label: string;
  days: number;
  ga4StartDate: '28daysAgo' | '90daysAgo' | '180daysAgo' | '485daysAgo';
}> = [
  { id: '28d', label: 'Last 28 Days', days: 28, ga4StartDate: '28daysAgo' },
  { id: '3m', label: '3 Months (90d)', days: 90, ga4StartDate: '90daysAgo' },
  { id: '6m', label: '6 Months (180d)', days: 180, ga4StartDate: '180daysAgo' },
  { id: '16m', label: 'All-Time (485d)', days: 485, ga4StartDate: '485daysAgo' },
];

export class GoogleApiAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

function roundNum(val: number, decimals = 2): number {
  if (!Number.isFinite(val)) return 0;
  const f = Math.pow(10, decimals);
  return Math.round(val * f) / f;
}

function formatYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPresetDateBounds(preset: SeoRangePreset) {
  const cfg = SEO_RANGE_PRESETS.find((p) => p.id === preset) || SEO_RANGE_PRESETS[1];
  const now = new Date();
  const yesterday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1)
  );
  const startObj = new Date(yesterday.getTime() - (cfg.days - 1) * 86400000);
  return {
    ...cfg,
    ga4EndDate: 'yesterday' as const,
    startDate: formatYmd(startObj),
    endDate: formatYmd(yesterday),
  };
}

async function googleFetchJson(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<any> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    throw new GoogleApiAuthError(
      data?.error?.message || 'Google session expired. Please sign in again.',
      401
    );
  }
  if (!res.ok) {
    throw new Error(data?.error?.message || `Google API request failed (${res.status})`);
  }
  return data;
}

export async function fetchGscSites(accessToken: string): Promise<GscSiteEntry[]> {
  const data = await googleFetchJson(
    'https://www.googleapis.com/webmasters/v3/sites',
    accessToken
  );
  const list = Array.isArray(data?.siteEntry) ? data.siteEntry : [];
  return list
    .filter((entry: any) => entry?.siteUrl)
    .map((entry: any) => ({
      siteUrl: String(entry.siteUrl),
      permissionLevel: String(entry.permissionLevel || 'siteRestrictedUser'),
    }));
}

async function queryGscDimension(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string,
  dimensions: string[],
  rowLimit: number
): Promise<any[]> {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
    siteUrl
  )}/searchAnalytics/query`;

  const data = await googleFetchJson(endpoint, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      startDate,
      endDate,
      dimensions,
      rowLimit,
    }),
  });
  return Array.isArray(data?.rows) ? data.rows : [];
}

export async function fetchGscReport(
  accessToken: string,
  siteUrl: string,
  rangePreset: SeoRangePreset,
  existingCrawlAudit: CrawlAuditSummary | null = null
): Promise<GscSyncData> {
  const { startDate, endDate } = getPresetDateBounds(rangePreset);

  const [
    queryRows,
    pageRows,
    countryRows,
    deviceRows,
    dateRows,
    appearanceRows,
    sitemapsRes,
  ] = await Promise.all([
    queryGscDimension(accessToken, siteUrl, startDate, endDate, ['query'], 1000),
    queryGscDimension(accessToken, siteUrl, startDate, endDate, ['page'], 1000),
    queryGscDimension(accessToken, siteUrl, startDate, endDate, ['country'], 100),
    queryGscDimension(accessToken, siteUrl, startDate, endDate, ['device'], 10),
    queryGscDimension(accessToken, siteUrl, startDate, endDate, ['date'], 500),
    queryGscDimension(accessToken, siteUrl, startDate, endDate, ['searchAppearance'], 25).catch(
      () => []
    ),
    googleFetchJson(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps`,
      accessToken
    ).catch(() => ({ sitemap: [] })),
  ]);

  const rows: GscQueryRow[] = queryRows.map((r: any) => ({
    query: String(r?.keys?.[0] || ''),
    clicks: Math.round(Number(r?.clicks || 0)),
    impressions: Math.round(Number(r?.impressions || 0)),
    ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
    position: roundNum(Number(r?.position || 0), 2),
  }));

  const pages: GscPageRow[] = pageRows.map((r: any) => ({
    page: String(r?.keys?.[0] || ''),
    clicks: Math.round(Number(r?.clicks || 0)),
    impressions: Math.round(Number(r?.impressions || 0)),
    ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
    position: roundNum(Number(r?.position || 0), 2),
  }));

  const mapDim = (arr: any[]): GscDimensionRow[] =>
    arr.map((r: any) => ({
      key: String(r?.keys?.[0] || ''),
      clicks: Math.round(Number(r?.clicks || 0)),
      impressions: Math.round(Number(r?.impressions || 0)),
      ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
      position: roundNum(Number(r?.position || 0), 2),
    }));

  const dates: GscDateRow[] = dateRows
    .map((r: any) => ({
      date: String(r?.keys?.[0] || ''),
      clicks: Math.round(Number(r?.clicks || 0)),
      impressions: Math.round(Number(r?.impressions || 0)),
      ctr: roundNum(Number(r?.ctr || 0) * 100, 2),
      position: roundNum(Number(r?.position || 0), 2),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const sitemaps: GscSitemapEntry[] = Array.isArray(sitemapsRes?.sitemap)
    ? sitemapsRes.sitemap.map((s: any) => ({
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

  const totalClicks = dates.reduce((acc, d) => acc + d.clicks, 0);
  const totalImpressions = dates.reduce((acc, d) => acc + d.impressions, 0);
  const averageCtr =
    totalImpressions > 0 ? roundNum((totalClicks / totalImpressions) * 100, 2) : 0;
  const totalWeight = dates.reduce((acc, d) => acc + Math.max(d.impressions, 1), 0);
  const averagePosition =
    totalWeight > 0
      ? roundNum(
          dates.reduce((acc, d) => acc + d.position * Math.max(d.impressions, 1), 0) /
            totalWeight,
          2
        )
      : 0;

  return {
    siteUrl,
    rangePreset,
    dateRange: { startDate, endDate },
    totalClicks,
    totalImpressions,
    averageCtr,
    averagePosition,
    rows,
    pages,
    countries: mapDim(countryRows),
    devices: mapDim(deviceRows),
    dates,
    searchAppearance: mapDim(appearanceRows),
    sitemaps,
    crawlAudit: existingCrawlAudit,
    syncedAt: new Date().toISOString(),
  };
}

export function buildCrawlAuditSummary(items: CrawlAuditItem[]): CrawlAuditSummary {
  const groups: Record<string, number> = {};
  let hasApi = false;
  let hasCsv = false;

  for (const item of items) {
    const state = item.coverageState || 'Unknown';
    groups[state] = (groups[state] || 0) + 1;
    if (item.source === 'api') hasApi = true;
    if (item.source === 'csv') hasCsv = true;
  }

  return {
    totalChecked: items.length,
    auditedAt: new Date().toISOString(),
    source: hasApi && hasCsv ? 'mixed' : hasCsv ? 'csv' : 'api',
    groups,
    items,
  };
}

export async function inspectUrlsBatch(
  accessToken: string,
  siteUrl: string,
  urls: string[],
  onProgress?: (checked: number, total: number) => void
): Promise<CrawlAuditSummary> {
  const uniqueUrls = Array.from(new Set(urls.filter(Boolean))).slice(0, 200);
  const results: CrawlAuditItem[] = [];
  const batchSize = 5;

  for (let i = 0; i < uniqueUrls.length; i += batchSize) {
    const batch = uniqueUrls.slice(i, i + batchSize);
    const settled = await Promise.all(
      batch.map(async (inspectionUrl): Promise<CrawlAuditItem> => {
        try {
          const res = await fetch(
            'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                inspectionUrl,
                siteUrl,
                languageCode: 'en-US',
              }),
            }
          );

          if (res.status === 401) {
            throw new GoogleApiAuthError('Session expired during URL inspection.', 401);
          }

          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            return {
              url: inspectionUrl,
              coverageState: data?.error?.message || `Inspection error (${res.status})`,
              source: 'api',
            };
          }

          const idx = data?.inspectionResult?.indexStatusResult || {};
          return {
            url: inspectionUrl,
            verdict: idx.verdict,
            coverageState: idx.coverageState || 'Unknown',
            indexingState: idx.indexingState,
            pageFetchState: idx.pageFetchState,
            robotsTxtState: idx.robotsTxtState,
            lastCrawlTime: idx.lastCrawlTime,
            googleCanonical: idx.googleCanonical,
            userCanonical: idx.userCanonical,
            crawledAs: idx.crawledAs,
            source: 'api',
          };
        } catch (err: any) {
          if (err instanceof GoogleApiAuthError) throw err;
          return {
            url: inspectionUrl,
            coverageState: err?.message || 'Network error',
            source: 'api',
          };
        }
      })
    );

    results.push(...settled);
    if (onProgress) onProgress(results.length, uniqueUrls.length);
  }

  return buildCrawlAuditSummary(results);
}

export function parseGscIndexingCsv(csvText: string, defaultReason = 'Imported from CSV'): CrawlAuditSummary {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV file appears empty.');
  }

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const urlIdx = headers.findIndex((h) => h === 'url' || h.includes('url'));
  if (urlIdx === -1) {
    throw new Error('CSV must include a URL column.');
  }
  const crawledIdx = headers.findIndex((h) => h.includes('crawl'));
  const reasonIdx = headers.findIndex(
    (h) => h.includes('reason') || h.includes('status') || h.includes('state')
  );

  const items: CrawlAuditItem[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const url = cols[urlIdx]?.trim();
    if (!url || !/^https?:\/\//i.test(url)) continue;
    const coverageState =
      (reasonIdx >= 0 ? cols[reasonIdx]?.trim() : '') || defaultReason;
    const lastCrawlTime = crawledIdx >= 0 ? cols[crawledIdx]?.trim() : undefined;
    items.push({
      url,
      coverageState,
      lastCrawlTime: lastCrawlTime || undefined,
      source: 'csv',
    });
  }

  if (items.length === 0) {
    throw new Error('No valid URLs found in the uploaded GSC Page Indexing CSV.');
  }

  return buildCrawlAuditSummary(items);
}

export async function fetchGa4Properties(accessToken: string): Promise<Ga4PropertyEntry[]> {
  const data = await googleFetchJson(
    'https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200',
    accessToken
  );

  const properties: Ga4PropertyEntry[] = [];
  const accounts = Array.isArray(data?.accountSummaries) ? data.accountSummaries : [];
  for (const acc of accounts) {
    const accountName = String(acc?.displayName || acc?.account || 'GA4 Account');
    const summaries = Array.isArray(acc?.propertySummaries) ? acc.propertySummaries : [];
    for (const prop of summaries) {
      const propertyId = String(prop?.property || '').replace(/^properties\//, '').trim();
      if (!propertyId) continue;
      properties.push({
        propertyId,
        displayName: String(prop?.displayName || `Property ${propertyId}`),
        accountName,
      });
    }
  }
  return properties;
}

function mFloat(row: any, idx: number): number {
  const n = Number(row?.metricValues?.[idx]?.value);
  return Number.isFinite(n) ? n : 0;
}

function mInt(row: any, idx: number): number {
  return Math.round(mFloat(row, idx));
}

function dVal(row: any, idx: number): string {
  return String(row?.dimensionValues?.[idx]?.value ?? '');
}

function normGa4Date(raw: string): string {
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  }
  return raw;
}

async function runGa4Report(
  accessToken: string,
  propertyId: string,
  body: Record<string, unknown>
): Promise<any[]> {
  const data = await googleFetchJson(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
      propertyId
    )}:runReport`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
  return Array.isArray(data?.rows) ? data.rows : [];
}

export async function fetchGa4Report(
  accessToken: string,
  property: Ga4PropertyEntry,
  rangePreset: SeoRangePreset
): Promise<Ga4SyncData> {
  const bounds = getPresetDateBounds(rangePreset);
  const dateRanges = [{ startDate: bounds.ga4StartDate, endDate: bounds.ga4EndDate }];

  const [
    totalsRows,
    sourceRows,
    pageRows,
    countryRows,
    deviceRows,
    dateRows,
    realtimeRes,
  ] = await Promise.all([
    runGa4Report(accessToken, property.propertyId, {
      dateRanges,
      metrics: [
        { name: 'activeUsers' },
        { name: 'newUsers' },
        { name: 'sessions' },
        { name: 'screenPageViews' },
        { name: 'averageSessionDuration' },
        { name: 'userEngagementDuration' },
        { name: 'engagementRate' },
        { name: 'bounceRate' },
        { name: 'engagedSessions' },
      ],
    }),
    runGa4Report(accessToken, property.propertyId, {
      dateRanges,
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
    runGa4Report(accessToken, property.propertyId, {
      dateRanges,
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
    runGa4Report(accessToken, property.propertyId, {
      dateRanges,
      dimensions: [{ name: 'country' }],
      metrics: [
        { name: 'sessions' },
        { name: 'activeUsers' },
        { name: 'screenPageViews' },
      ],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 50,
    }),
    runGa4Report(accessToken, property.propertyId, {
      dateRanges,
      dimensions: [{ name: 'deviceCategory' }],
      metrics: [
        { name: 'sessions' },
        { name: 'activeUsers' },
        { name: 'screenPageViews' },
      ],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    }),
    runGa4Report(accessToken, property.propertyId, {
      dateRanges,
      dimensions: [{ name: 'date' }],
      metrics: [
        { name: 'activeUsers' },
        { name: 'newUsers' },
        { name: 'sessions' },
        { name: 'screenPageViews' },
        { name: 'engagementRate' },
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
      ],
      orderBys: [{ dimension: { dimensionName: 'date' } }],
      limit: 500,
    }),
    googleFetchJson(
      `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
        property.propertyId
      )}:runRealtimeReport`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          metrics: [{ name: 'activeUsers' }],
        }),
      }
    ).catch(() => ({ rows: [] })),
  ]);

  const tr = totalsRows[0];
  const activeUsers = tr ? mInt(tr, 0) : 0;
  const userEngagementDuration = tr ? roundNum(mFloat(tr, 5), 1) : 0;
  const realtimeActiveUsers = Array.isArray(realtimeRes?.rows) && realtimeRes.rows[0]
    ? mInt(realtimeRes.rows[0], 0)
    : 0;

  const totals: Ga4Totals = {
    activeUsers,
    newUsers: tr ? mInt(tr, 1) : 0,
    sessions: tr ? mInt(tr, 2) : 0,
    pageViews: tr ? mInt(tr, 3) : 0,
    avgSessionDuration: tr ? roundNum(mFloat(tr, 4), 1) : 0,
    userEngagementDuration,
    avgEngagementTimePerUser:
      activeUsers > 0 ? roundNum(userEngagementDuration / activeUsers, 1) : 0,
    engagementRate: tr ? roundNum(mFloat(tr, 6) * 100, 2) : 0,
    bounceRate: tr ? roundNum(mFloat(tr, 7) * 100, 2) : 0,
    engagedSessions: tr ? mInt(tr, 8) : 0,
    realtimeActiveUsers,
  };

  const sources: Ga4SourceRow[] = sourceRows.map((r: any) => ({
    channelGroup: dVal(r, 0),
    sourceMedium: dVal(r, 1),
    sessions: mInt(r, 0),
    activeUsers: mInt(r, 1),
    engagementRate: roundNum(mFloat(r, 2) * 100, 2),
    pageViews: mInt(r, 3),
  }));

  const pages: Ga4PageRow[] = pageRows.map((r: any) => ({
    pagePath: dVal(r, 0),
    pageTitle: dVal(r, 1),
    pageViews: mInt(r, 0),
    activeUsers: mInt(r, 1),
    sessions: mInt(r, 2),
    engagementRate: roundNum(mFloat(r, 3) * 100, 2),
    avgSessionDuration: roundNum(mFloat(r, 4), 1),
  }));

  const countries: Ga4SimpleRow[] = countryRows.map((r: any) => ({
    key: dVal(r, 0),
    sessions: mInt(r, 0),
    activeUsers: mInt(r, 1),
    pageViews: mInt(r, 2),
  }));

  const devices: Ga4SimpleRow[] = deviceRows.map((r: any) => ({
    key: dVal(r, 0),
    sessions: mInt(r, 0),
    activeUsers: mInt(r, 1),
    pageViews: mInt(r, 2),
  }));

  const dates: Ga4DateRow[] = dateRows
    .map((r: any) => ({
      date: normGa4Date(dVal(r, 0)),
      activeUsers: mInt(r, 0),
      newUsers: mInt(r, 1),
      sessions: mInt(r, 2),
      pageViews: mInt(r, 3),
      engagementRate: roundNum(mFloat(r, 4) * 100, 2),
      bounceRate: roundNum(mFloat(r, 5) * 100, 2),
      avgSessionDuration: roundNum(mFloat(r, 6), 1),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    propertyId: property.propertyId,
    propertyName: property.displayName,
    accountName: property.accountName,
    rangePreset,
    dateRange: { startDate: bounds.startDate, endDate: bounds.endDate },
    totals,
    sources,
    pages,
    countries,
    devices,
    dates,
    syncedAt: new Date().toISOString(),
  };
}

export function buildAiSeoReportText(
  gsc: GscSyncData | null,
  ga4: Ga4SyncData | null
): string {
  const lines: string[] = [];
  lines.push('# ZeenaPrompt Live SEO & Analytics Report');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push('');

  if (gsc) {
    lines.push(`## Google Search Console (${gsc.siteUrl})`);
    lines.push(`Range: ${gsc.dateRange.startDate} to ${gsc.dateRange.endDate} (${gsc.rangePreset})`);
    lines.push(
      `- Total Clicks: ${gsc.totalClicks} | Total Impressions: ${gsc.totalImpressions} | Avg CTR: ${gsc.averageCtr}% | Avg Position: #${gsc.averagePosition}`
    );
    lines.push('');
    lines.push('### Top 20 Queries');
    for (const q of gsc.rows.slice(0, 20)) {
      lines.push(
        `- "${q.query}": ${q.clicks} clicks, ${q.impressions} imp, ${q.ctr}% CTR, pos #${q.position}`
      );
    }
    const striking = gsc.rows
      .filter((q) => q.position >= 4 && q.position <= 20 && q.impressions >= 15)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 15);
    if (striking.length > 0) {
      lines.push('');
      lines.push('### Striking Distance Keywords (Pos 4-20)');
      for (const q of striking) {
        lines.push(`- "${q.query}": ${q.impressions} imp, ${q.clicks} clicks, pos #${q.position}`);
      }
    }
    lines.push('');
    lines.push('### Top 15 Pages');
    for (const p of gsc.pages.slice(0, 15)) {
      lines.push(`- ${p.page}: ${p.clicks} clicks, ${p.impressions} imp, pos #${p.position}`);
    }
    if (gsc.crawlAudit) {
      lines.push('');
      lines.push(`### Crawl & Index Audit (${gsc.crawlAudit.totalChecked} URLs)`);
      for (const [state, count] of Object.entries(gsc.crawlAudit.groups)) {
        lines.push(`- ${state}: ${count}`);
      }
    }
    lines.push('');
  }

  if (ga4) {
    lines.push(`## Google Analytics 4 (${ga4.propertyName} - ${ga4.propertyId})`);
    lines.push(`Range: ${ga4.dateRange.startDate} to ${ga4.dateRange.endDate} (${ga4.rangePreset})`);
    lines.push(
      `- Active Users: ${ga4.totals.activeUsers} (New: ${ga4.totals.newUsers}) | Sessions: ${ga4.totals.sessions} | Page Views: ${ga4.totals.pageViews}`
    );
    lines.push(
      `- Engagement Rate: ${ga4.totals.engagementRate}% | Avg Engagement/User: ${ga4.totals.avgEngagementTimePerUser}s | Bounce Rate: ${ga4.totals.bounceRate}% | Realtime Active: ${ga4.totals.realtimeActiveUsers}`
    );
    lines.push('');
    lines.push('### Top Traffic Sources');
    for (const s of ga4.sources.slice(0, 10)) {
      lines.push(`- ${s.channelGroup} (${s.sourceMedium}): ${s.sessions} sessions, ${s.activeUsers} users`);
    }
    lines.push('');
    lines.push('### Top GA4 Pages');
    for (const p of ga4.pages.slice(0, 15)) {
      lines.push(`- ${p.pagePath}: ${p.pageViews} views, ${p.activeUsers} users`);
    }
  }

  return lines.join('\n');
}
