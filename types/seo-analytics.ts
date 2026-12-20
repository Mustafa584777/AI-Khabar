export type SeoRangePreset = '28d' | '3m' | '6m' | '16m';

export interface GscSiteEntry {
  siteUrl: string;
  permissionLevel: string;
}

export interface Ga4PropertyEntry {
  propertyId: string;
  displayName: string;
  accountName: string;
}

export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscPageRow {
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscDimensionRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscDateRow {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscSitemapEntry {
  path: string;
  lastSubmitted?: string;
  isPending?: boolean;
  isSitemapsIndex?: boolean;
  lastDownloaded?: string;
  warnings?: string;
  errors?: string;
  contents?: Array<{
    type?: string;
    submitted?: string;
    indexed?: string;
  }>;
}

export interface CrawlAuditItem {
  url: string;
  verdict?: string;
  coverageState: string;
  indexingState?: string;
  pageFetchState?: string;
  robotsTxtState?: string;
  lastCrawlTime?: string;
  googleCanonical?: string;
  userCanonical?: string;
  crawledAs?: string;
  source: 'api' | 'csv';
}

export interface CrawlAuditSummary {
  totalChecked: number;
  auditedAt: string;
  source: 'api' | 'csv' | 'mixed';
  groups: Record<string, number>;
  items: CrawlAuditItem[];
}

export interface GscCombinedRow {
  key: string;
  webClicks: number;
  imageClicks: number;
  webImpressions: number;
  imageImpressions: number;
  webCtr: number;
  imageCtr: number;
  webPosition: number;
  imagePosition: number;
}

export interface GscRecentSnapshot {
  label: string;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  searchTypeFilter: string;
  webTotals: {
    clicks: number;
    impressions: number;
    ctr: number;
    avgPosition: number;
  };
  imageTotals: {
    clicks: number;
    impressions: number;
    ctr: number;
    avgPosition: number;
  };
  combinedTotals: {
    clicks: number;
    impressions: number;
  };
  queries: GscCombinedRow[];
  pages: GscCombinedRow[];
  countries: GscCombinedRow[];
  devices: GscCombinedRow[];
  source: 'csv_manual_merge';
  mergedAt: string;
}

export interface GscSyncData {
  siteUrl: string;
  rangePreset: SeoRangePreset;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  totalClicks: number;
  totalImpressions: number;
  averageCtr: number;
  averagePosition: number;
  rows: GscQueryRow[];
  pages: GscPageRow[];
  countries: GscDimensionRow[];
  devices: GscDimensionRow[];
  dates: GscDateRow[];
  searchAppearance: GscDimensionRow[];
  sitemaps: GscSitemapEntry[];
  crawlAudit: CrawlAuditSummary | null;
  recent7d?: GscRecentSnapshot;
  snapshots?: GscRecentSnapshot[];
  syncedAt: string;
}

export interface Ga4Totals {
  activeUsers: number;
  newUsers: number;
  sessions: number;
  pageViews: number;
  avgSessionDuration: number;
  userEngagementDuration: number;
  avgEngagementTimePerUser: number;
  engagementRate: number;
  bounceRate: number;
  engagedSessions: number;
  realtimeActiveUsers: number;
}

export interface Ga4SourceRow {
  channelGroup: string;
  sourceMedium: string;
  sessions: number;
  activeUsers: number;
  engagementRate: number;
  pageViews: number;
}

export interface Ga4PageRow {
  pagePath: string;
  pageTitle: string;
  pageViews: number;
  activeUsers: number;
  sessions: number;
  engagementRate: number;
  avgSessionDuration: number;
}

export interface Ga4SimpleRow {
  key: string;
  sessions: number;
  activeUsers: number;
  pageViews: number;
}

export interface Ga4DateRow {
  date: string;
  activeUsers: number;
  newUsers: number;
  sessions: number;
  pageViews: number;
  engagementRate: number;
  bounceRate: number;
  avgSessionDuration: number;
}

export interface Ga4SyncData {
  propertyId: string;
  propertyName: string;
  accountName: string;
  rangePreset: SeoRangePreset;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  totals: Ga4Totals;
  sources: Ga4SourceRow[];
  pages: Ga4PageRow[];
  countries: Ga4SimpleRow[];
  devices: Ga4SimpleRow[];
  dates: Ga4DateRow[];
  syncedAt: string;
}
