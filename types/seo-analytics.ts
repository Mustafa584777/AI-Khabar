export interface GscSiteEntry {
  siteUrl: string;
  permissionLevel: string;
}

export interface Ga4PropertyEntry {
  propertyId: string;
  displayName: string;
  accountName: string;
}

export interface GscMetricTotals {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscDailyPoint extends GscMetricTotals {
  date: string;
}

export interface GscQueryRow extends GscMetricTotals {
  query: string;
}

export interface GscPageRow extends GscMetricTotals {
  page: string;
}

export interface GscDimensionRow extends GscMetricTotals {
  key: string;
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

export interface Ga4Totals {
  activeUsers: number;
  newUsers: number;
  sessions: number;
  screenPageViews: number;
  engagementRate: number;
  averageSessionDuration: number;
  bounceRate: number;
}

export interface Ga4DailyPoint extends Ga4Totals {
  date: string;
}

export interface Ga4PageRow {
  pagePath: string;
  pageTitle: string;
  screenPageViews: number;
  activeUsers: number;
  sessions: number;
  engagementRate: number;
  averageSessionDuration: number;
}

export interface Ga4SourceRow {
  channelGroup: string;
  sourceMedium: string;
  sessions: number;
  activeUsers: number;
  engagementRate: number;
  screenPageViews: number;
}

export interface Ga4SimpleRow {
  key: string;
  sessions: number;
  activeUsers: number;
  screenPageViews: number;
}

export interface SeoOpportunityInsights {
  zeroClickHighImpressionQueries: GscQueryRow[];
  strikingDistanceQueries: GscQueryRow[];
  lowCtrTopPages: GscPageRow[];
}

export interface SeoAnalyticsSnapshot {
  schemaVersion: 1;
  generatedAt: string;
  siteUrl: string;
  ga4PropertyId?: string;
  ga4PropertyName?: string;
  dateRange: {
    startDate: string;
    endDate: string;
    days: number;
  };
  gsc: {
    totals: GscMetricTotals;
    recent7dTotals: GscMetricTotals;
    previous7dTotals: GscMetricTotals;
    dailyChart: GscDailyPoint[];
    topQueries: GscQueryRow[];
    topPages: GscPageRow[];
    countries: GscDimensionRow[];
    devices: GscDimensionRow[];
    searchAppearance: GscDimensionRow[];
    sitemaps: GscSitemapEntry[];
  };
  ga4: {
    totals: Ga4Totals;
    dailyChart: Ga4DailyPoint[];
    topPages: Ga4PageRow[];
    trafficSources: Ga4SourceRow[];
    countries: Ga4SimpleRow[];
    devices: Ga4SimpleRow[];
  } | null;
  ga4Error?: string;
  insights: SeoOpportunityInsights;
}
