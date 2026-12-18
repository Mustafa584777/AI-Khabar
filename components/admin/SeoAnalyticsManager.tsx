'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Layers,
  Loader2,
  LogOut,
  MapPin,
  MonitorSmartphone,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  clearCachedSeoAccessToken,
  getCachedSeoAccessToken,
  getGoogleOAuthClientId,
  signInWithGoogleForSeo,
  signOutSeoGoogle,
} from '@/lib/google-seo-auth';
import {
  buildAiSeoReportText,
  fetchGa4Properties,
  fetchGa4Report,
  fetchGscReport,
  fetchGscSites,
  GoogleApiAuthError,
  inspectUrlsBatch,
  parseGscIndexingCsv,
  SEO_RANGE_PRESETS,
} from '@/lib/google-seo-client';
import { getPromptSlug } from '@/lib/utils';
import type {
  Ga4PropertyEntry,
  Ga4SyncData,
  GscSiteEntry,
  GscSyncData,
  SeoRangePreset,
} from '@/types/seo-analytics';

const PREF_SITE_KEY = 'zeena_seo_pref_site_url';
const PREF_GA4_KEY = 'zeena_seo_pref_ga4_id';
const PREF_RANGE_KEY = 'zeena_seo_pref_range';
const PREF_EMAIL_HINT_KEY = 'zeena_seo_preferred_email_hint';
const DEFAULT_SEO_EMAIL_HINT = '';
const CACHED_GSC_JSON_KEY = 'zeena_gsc_report_cache_v1';
const CACHED_GA4_JSON_KEY = 'zeena_ga4_report_cache_v1';

type PlatformTab = 'gsc' | 'ga4';
type GscSubTab =
  | 'queries'
  | 'pages'
  | 'countries'
  | 'devices'
  | 'dates'
  | 'sitemaps'
  | 'crawl-audit';
type Ga4SubTab = 'sources' | 'pages' | 'countries' | 'devices' | 'dates';

function fmtNum(n: number | undefined | null): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0';
  return n.toLocaleString();
}

function fmtDuration(seconds: number | undefined | null): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export const SeoAnalyticsManager = () => {
  const { showToast, posts, settings } = useApp();

  // OAuth session state (access token in memory only; never saved in localStorage)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [originCopied, setOriginCopied] = useState(false);
  const [runtimeOAuthClientId, setRuntimeOAuthClientId] = useState<string>('');
  const [preferredEmailHint, setPreferredEmailHint] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_SEO_EMAIL_HINT;
    const saved = localStorage.getItem(PREF_EMAIL_HINT_KEY);
    if (!saved || saved === 'iphone15covers@gmail.com') return DEFAULT_SEO_EMAIL_HINT;
    return saved;
  });

  // Shared platform controls
  const [platformTab, setPlatformTab] = useState<PlatformTab>('gsc');
  const [rangePreset, setRangePreset] = useState<SeoRangePreset>(() => {
    if (typeof window === 'undefined') return '3m';
    const saved = localStorage.getItem(PREF_RANGE_KEY) as SeoRangePreset | null;
    return saved === '28d' || saved === '3m' || saved === '6m' || saved === '16m' ? saved : '3m';
  });

  // Properties
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [gscSites, setGscSites] = useState<GscSiteEntry[]>([]);
  const [selectedSiteUrl, setSelectedSiteUrl] = useState<string>('');
  const [ga4Properties, setGa4Properties] = useState<Ga4PropertyEntry[]>([]);
  const [selectedGa4Id, setSelectedGa4Id] = useState<string>('');

  // Report Data (real fetched JSON cached in localStorage + server JSON)
  const [gscData, setGscData] = useState<GscSyncData | null>(null);
  const [ga4Data, setGa4Data] = useState<Ga4SyncData | null>(null);
  const [isFetchingGsc, setIsFetchingGsc] = useState(false);
  const [isFetchingGa4, setIsFetchingGa4] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Sync Data for AI Chat (Local + GitHub 4 files)
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [githubCommitSha, setGithubCommitSha] = useState<string | null>(null);
  const [githubRepoLabel, setGithubRepoLabel] = useState<string>('Mustafa584777/AI-Khabar');
  const [reportCopied, setReportCopied] = useState(false);

  // GSC Sub-Tabs & Filters
  const [gscSubTab, setGscSubTab] = useState<GscSubTab>('queries');
  const [querySearch, setQuerySearch] = useState('');
  const [querySort, setQuerySort] = useState<'clicks' | 'impressions' | 'ctr' | 'position'>(
    'impressions'
  );
  const [gscPageSearch, setGscPageSearch] = useState('');

  // Crawl & Index Audit
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectProgress, setInspectProgress] = useState<{ checked: number; total: number } | null>(
    null
  );
  const [auditFilter, setAuditFilter] = useState<string>('ALL');
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // GA4 Sub-Tabs & Filters
  const [ga4SubTab, setGa4SubTab] = useState<Ga4SubTab>('sources');
  const [ga4PageSearch, setGa4PageSearch] = useState('');

  const persistGscLocally = useCallback(async (data: GscSyncData) => {
    setGscData(data);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(CACHED_GSC_JSON_KEY, JSON.stringify(data));
      } catch {}
    }
    try {
      await fetch('/api/gsc/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch {}
  }, []);

  const persistGa4Locally = useCallback(async (data: Ga4SyncData) => {
    setGa4Data(data);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(CACHED_GA4_JSON_KEY, JSON.stringify(data));
      } catch {}
    }
    try {
      await fetch('/api/ga4/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch {}
  }, []);

  // Load any previously synced report cache + check in-memory OAuth token
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (typeof window !== 'undefined') {
          const cachedGsc = localStorage.getItem(CACHED_GSC_JSON_KEY);
          if (cachedGsc) {
            const parsed = JSON.parse(cachedGsc) as GscSyncData;
            if (parsed?.siteUrl) setGscData(parsed);
          }
          const cachedGa4 = localStorage.getItem(CACHED_GA4_JSON_KEY);
          if (cachedGa4) {
            const parsed = JSON.parse(cachedGa4) as Ga4SyncData;
            if (parsed?.propertyId) setGa4Data(parsed);
          }
        }

        const [gscRes, ga4Res, ghRes] = await Promise.all([
          fetch('/api/gsc/sync', { cache: 'no-store' }).catch(() => null),
          fetch('/api/ga4/sync', { cache: 'no-store' }).catch(() => null),
          fetch('/api/admin/google-seo/sync-github', { cache: 'no-store' }).catch(() => null),
        ]);

        if (!active) return;

        if (gscRes?.ok) {
          const json = await gscRes.json().catch(() => null);
          if (json?.data?.siteUrl) setGscData(json.data);
        }
        if (ga4Res?.ok) {
          const json = await ga4Res.json().catch(() => null);
          if (json?.data?.propertyId) setGa4Data(json.data);
        }
        if (ghRes?.ok) {
          const json = await ghRes.json().catch(() => null);
          if (json?.owner && json?.repo) {
            setGithubRepoLabel(`${json.owner}/${json.repo}`);
          }
          if (typeof json?.oauthClientId === 'string' && json.oauthClientId.trim()) {
            setRuntimeOAuthClientId(json.oauthClientId.trim());
          }
        }
      } finally {
        if (active) {
          const token = getCachedSeoAccessToken();
          if (token) {
            setAccessToken(token);
            setNeedsAuth(false);
          } else {
            setNeedsAuth(true);
          }
          setIsCheckingAuth(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const handleAuthExpired = useCallback((message?: string) => {
    clearCachedSeoAccessToken();
    setAccessToken(null);
    setNeedsAuth(true);
    setAuthNotice(
      message || 'Your Google OAuth session expired. Please sign in with Google again.'
    );
  }, []);

  const fetchBothReports = useCallback(
    async (
      token: string,
      siteUrl: string,
      ga4Prop: Ga4PropertyEntry | undefined,
      preset: SeoRangePreset
    ) => {
      setApiError(null);
      if (typeof window !== 'undefined') {
        localStorage.setItem(PREF_RANGE_KEY, preset);
        if (siteUrl) localStorage.setItem(PREF_SITE_KEY, siteUrl);
        if (ga4Prop?.propertyId) localStorage.setItem(PREF_GA4_KEY, ga4Prop.propertyId);
      }

      const tasks: Promise<void>[] = [];

      if (siteUrl) {
        setIsFetchingGsc(true);
        tasks.push(
          fetchGscReport(token, siteUrl, preset, gscData?.crawlAudit || null)
            .then((report) => persistGscLocally(report))
            .catch((err: any) => {
              if (err instanceof GoogleApiAuthError || err?.status === 401) {
                throw err;
              }
              setApiError((prev) => prev || `GSC Error: ${err?.message || 'Fetch failed'}`);
            })
            .finally(() => setIsFetchingGsc(false))
        );
      }

      if (ga4Prop) {
        setIsFetchingGa4(true);
        tasks.push(
          fetchGa4Report(token, ga4Prop, preset)
            .then((report) => persistGa4Locally(report))
            .catch((err: any) => {
              if (err instanceof GoogleApiAuthError || err?.status === 401) {
                throw err;
              }
              setApiError((prev) =>
                prev
                  ? `${prev} | GA4 Error: ${err?.message || 'Fetch failed'}`
                  : `GA4 Error: ${err?.message || 'Fetch failed'}`
              );
            })
            .finally(() => setIsFetchingGa4(false))
        );
      }

      try {
        await Promise.all(tasks);
      } catch (err: any) {
        if (err instanceof GoogleApiAuthError || err?.status === 401) {
          handleAuthExpired(err.message);
        }
      }
    },
    [gscData?.crawlAudit, handleAuthExpired, persistGa4Locally, persistGscLocally]
  );

  const discoverAndLoad = useCallback(
    async (token: string, presetToUse: SeoRangePreset) => {
      setIsDiscovering(true);
      setApiError(null);
      try {
        const [sitesList, propsList] = await Promise.all([
          fetchGscSites(token).catch((err) => {
            if (err instanceof GoogleApiAuthError) throw err;
            setApiError(`Search Console Sites: ${err?.message || 'Failed to list sites'}`);
            return [] as GscSiteEntry[];
          }),
          fetchGa4Properties(token).catch((err) => {
            if (err instanceof GoogleApiAuthError) throw err;
            setApiError((prev) =>
              prev
                ? `${prev} | GA4 Properties: ${err?.message || 'Failed'}`
                : `GA4 Properties: ${err?.message || 'Failed'}`
            );
            return [] as Ga4PropertyEntry[];
          }),
        ]);

        setGscSites(sitesList);
        setGa4Properties(propsList);

        const savedSite = typeof window !== 'undefined' ? localStorage.getItem(PREF_SITE_KEY) : null;
        const savedGa4 = typeof window !== 'undefined' ? localStorage.getItem(PREF_GA4_KEY) : null;

        const bestSite =
          sitesList.find((s) => s.siteUrl === savedSite)?.siteUrl ||
          sitesList.find((s) => s.siteUrl.toLowerCase().includes('zeenaprompt'))?.siteUrl ||
          sitesList[0]?.siteUrl ||
          '';

        const bestGa4Prop =
          propsList.find((p) => p.propertyId === savedGa4) ||
          propsList.find((p) => p.displayName.toLowerCase().includes('zeenaprompt')) ||
          propsList[0];

        setSelectedSiteUrl(bestSite);
        setSelectedGa4Id(bestGa4Prop?.propertyId || '');

        if (bestSite || bestGa4Prop) {
          await fetchBothReports(token, bestSite, bestGa4Prop, presetToUse);
        }
      } catch (err: any) {
        if (err instanceof GoogleApiAuthError || err?.status === 401) {
          handleAuthExpired(err.message);
          return;
        }
        setApiError(err?.message || 'Failed to connect to Google APIs.');
      } finally {
        setIsDiscovering(false);
      }
    },
    [fetchBothReports, handleAuthExpired]
  );

  const activeOAuthClientId = runtimeOAuthClientId || getGoogleOAuthClientId();

  const handleGoogleSignIn = async (switchAccount = false) => {
    setIsSigningIn(true);
    setAuthNotice(null);
    setApiError(null);
    try {
      const cleanHint = preferredEmailHint.trim();
      if (typeof window !== 'undefined') {
        localStorage.setItem(PREF_EMAIL_HINT_KEY, cleanHint);
      }
      const { accessToken: freshToken } = await signInWithGoogleForSeo({
        hint: switchAccount ? undefined : cleanHint || undefined,
        switchAccount,
        clientId: activeOAuthClientId,
      });
      setAccessToken(freshToken);
      setNeedsAuth(false);
      await discoverAndLoad(freshToken, rangePreset);
    } catch (err: any) {
      setAuthNotice(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleFetchFreshLive = async () => {
    if (!accessToken) {
      await handleGoogleSignIn(false);
      return;
    }
    const matchedGa4 = ga4Properties.find((p) => p.propertyId === selectedGa4Id);
    if (!selectedSiteUrl && !matchedGa4) {
      await discoverAndLoad(accessToken, rangePreset);
      return;
    }
    await fetchBothReports(accessToken, selectedSiteUrl, matchedGa4, rangePreset);
  };

  const handleDisconnect = async () => {
    await signOutSeoGoogle();
    setAccessToken(null);
    setNeedsAuth(true);
    setApiError(null);
  };

  const handleRangeChange = async (newPreset: SeoRangePreset) => {
    setRangePreset(newPreset);
    if (accessToken) {
      const matchedGa4 = ga4Properties.find((p) => p.propertyId === selectedGa4Id);
      await fetchBothReports(accessToken, selectedSiteUrl, matchedGa4, newPreset);
    }
  };

  // Single "Sync Data for AI Chat" button -> fetches fresh if signed in, saves /api/gsc/sync + /api/ga4/sync, pushes 4 files to GitHub
  const handleSyncDataForAiChat = async () => {
    if (isSyncingAll) return;
    setIsSyncingAll(true);
    setApiError(null);

    try {
      let latestGsc = gscData;
      let latestGa4 = ga4Data;

      if (accessToken) {
        const matchedGa4 = ga4Properties.find((p) => p.propertyId === selectedGa4Id);
        const [freshGsc, freshGa4] = await Promise.all([
          selectedSiteUrl
            ? fetchGscReport(
                accessToken,
                selectedSiteUrl,
                rangePreset,
                gscData?.crawlAudit || null
              ).catch(() => null)
            : Promise.resolve(null),
          matchedGa4
            ? fetchGa4Report(accessToken, matchedGa4, rangePreset).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (freshGsc) {
          latestGsc = freshGsc;
          await persistGscLocally(freshGsc);
        }
        if (freshGa4) {
          latestGa4 = freshGa4;
          await persistGa4Locally(freshGa4);
        }
      } else {
        if (latestGsc) await persistGscLocally(latestGsc);
        if (latestGa4) await persistGa4Locally(latestGa4);
      }

      if (!latestGsc && !latestGa4) {
        showToast('Sign in with Google first to fetch GSC or GA4 data before syncing.');
        return;
      }

      const pushRes = await fetch('/api/admin/google-seo/sync-github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gscData: latestGsc,
          ga4Data: latestGa4,
        }),
      });
      const pushJson = await pushRes.json().catch(() => ({}));
      if (!pushRes.ok || !pushJson?.success) {
        setApiError(pushJson?.error || 'GitHub sync failed.');
        showToast(pushJson?.error || 'GitHub sync failed.');
        return;
      }

      setGithubCommitSha(pushJson.commitSha || 'synced');
      showToast(
        pushJson.message ||
          'Synced GSC + GA4 JSON files to local & GitHub (4 files)!'
      );
    } catch (err: any) {
      if (err instanceof GoogleApiAuthError || err?.status === 401) {
        handleAuthExpired(err.message);
        return;
      }
      setApiError(err?.message || 'Failed to sync SEO data.');
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleCopyAiReport = async () => {
    if (!gscData && !ga4Data) {
      showToast('Fetch GSC or GA4 data first.');
      return;
    }
    const text = buildAiSeoReportText(gscData, ga4Data);
    try {
      await navigator.clipboard.writeText(text);
      setReportCopied(true);
      showToast('AI SEO Report copied to clipboard!');
      setTimeout(() => setReportCopied(false), 2500);
    } catch {
      showToast('Failed to copy report.');
    }
  };

  const handleRunCrawlAudit = async () => {
    if (!accessToken || !selectedSiteUrl || isInspecting) return;
    setIsInspecting(true);
    setApiError(null);

    try {
      const cleanBaseUrl = (
        settings?.siteUrl || 'https://zeenaprompt.com'
      ).replace(/\/+$/, '');

      const candidateUrls: string[] = [];
      candidateUrls.push(`${cleanBaseUrl}/`);

      if (gscData?.pages) {
        for (const p of gscData.pages) {
          if (p.page) candidateUrls.push(p.page);
        }
      }

      for (const post of posts) {
        if (post?.status === 'published') {
          const slug = getPromptSlug(post);
          if (slug) candidateUrls.push(`${cleanBaseUrl}/${slug}`);
        }
      }

      const uniqueUrls = Array.from(new Set(candidateUrls)).slice(0, 200);
      setInspectProgress({ checked: 0, total: uniqueUrls.length });

      const summary = await inspectUrlsBatch(
        accessToken,
        selectedSiteUrl,
        uniqueUrls,
        (checked, total) => setInspectProgress({ checked, total })
      );

      if (gscData) {
        await persistGscLocally({ ...gscData, crawlAudit: summary });
      }
      showToast(`Crawl & Index Audit completed (${summary.totalChecked} URLs checked).`);
    } catch (err: any) {
      if (err instanceof GoogleApiAuthError || err?.status === 401) {
        handleAuthExpired(err.message);
        return;
      }
      setApiError(err?.message || 'URL Inspection audit failed.');
    } finally {
      setIsInspecting(false);
      setInspectProgress(null);
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsedSummary = parseGscIndexingCsv(
        text,
        file.name.replace(/\.csv$/i, '')
      );

      const baseGsc: GscSyncData = gscData || {
        siteUrl: selectedSiteUrl || 'sc-domain:zeenaprompt.com',
        rangePreset,
        dateRange: { startDate: '', endDate: '' },
        totalClicks: 0,
        totalImpressions: 0,
        averageCtr: 0,
        averagePosition: 0,
        rows: [],
        pages: [],
        countries: [],
        devices: [],
        dates: [],
        searchAppearance: [],
        sitemaps: [],
        crawlAudit: parsedSummary,
        syncedAt: new Date().toISOString(),
      };

      await persistGscLocally({
        ...baseGsc,
        crawlAudit: parsedSummary,
      });
      showToast(`Imported ${parsedSummary.totalChecked} URLs from ${file.name}!`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to parse GSC CSV file.');
    } finally {
      e.target.value = '';
    }
  };

  const filteredQueries = useMemo(() => {
    if (!gscData?.rows) return [];
    const term = querySearch.trim().toLowerCase();
    const list = term
      ? gscData.rows.filter((q) => q.query.toLowerCase().includes(term))
      : gscData.rows;
    return [...list].sort((a, b) =>
      querySort === 'position' ? a.position - b.position : b[querySort] - a[querySort]
    );
  }, [gscData, querySearch, querySort]);

  const filteredGscPages = useMemo(() => {
    if (!gscData?.pages) return [];
    const term = gscPageSearch.trim().toLowerCase();
    return term ? gscData.pages.filter((p) => p.page.toLowerCase().includes(term)) : gscData.pages;
  }, [gscData, gscPageSearch]);

  const filteredGa4Pages = useMemo(() => {
    if (!ga4Data?.pages) return [];
    const term = ga4PageSearch.trim().toLowerCase();
    return term
      ? ga4Data.pages.filter(
          (p) =>
            p.pagePath.toLowerCase().includes(term) ||
            p.pageTitle.toLowerCase().includes(term)
        )
      : ga4Data.pages;
  }, [ga4Data, ga4PageSearch]);

  const filteredAuditItems = useMemo(() => {
    const items = gscData?.crawlAudit?.items || [];
    if (auditFilter === 'ALL') return items;
    return items.filter((i) => i.coverageState === auditFilter);
  }, [gscData?.crawlAudit, auditFilter]);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  if (isCheckingAuth) {
    return (
      <div className="p-6 sm:p-8 max-w-6xl mx-auto">
        <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 p-10 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          <p className="text-sm font-semibold text-neutral-600 dark:text-neutral-300">
            Initializing Google Search Console &amp; GA4 Workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Shared Controls & Connection Header */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
                Google Search Console &amp; Analytics (GA4)
              </h1>
              {!needsAuth && accessToken ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Google Connected</span>
                </span>
              ) : gscData || ga4Data ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Saved Report Loaded (Refresh par login nahi maangega)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                  <span>Sign-In Required for Live Fetch</span>
                </span>
              )}
              {githubCommitSha && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-mono font-bold">
                  GitHub: {githubCommitSha.slice(0, 7)}
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              {gscData?.syncedAt || ga4Data?.syncedAt ? (
                <>
                  {preferredEmailHint.trim() ? (
                    <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                      Preferred Account: {preferredEmailHint.trim()} •{' '}
                    </span>
                  ) : null}
                  {gscData?.syncedAt
                    ? `GSC (${gscData.rangePreset}): ${new Date(gscData.syncedAt).toLocaleString()}`
                    : 'GSC: Not synced'}
                  {' • '}
                  {ga4Data?.syncedAt
                    ? `GA4 (${ga4Data.rangePreset}): ${new Date(ga4Data.syncedAt).toLocaleString()}`
                    : 'GA4: Not synced'}
                </>
              ) : (
                <>
                  Sign in with your Google account to pull live Search Console + GA4 data and push
                  JSON files to <span className="font-mono">{githubRepoLabel}</span>.
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleFetchFreshLive}
              disabled={isSigningIn || isDiscovering || isFetchingGsc || isFetchingGa4}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-900 dark:bg-blue-600 hover:bg-neutral-800 dark:hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSigningIn || isDiscovering || isFetchingGsc || isFetchingGa4 ? 'animate-spin' : ''}`}
              />
              <span>Fetch Fresh Live Data</span>
            </button>

            <button
              type="button"
              onClick={handleSyncDataForAiChat}
              disabled={isSyncingAll || (!accessToken && !gscData && !ga4Data)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm cursor-pointer"
              id="seo-sync-ai-chat-btn"
            >
              {isSyncingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              <span>{isSyncingAll ? 'Syncing to GitHub...' : 'Sync Data for AI Chat'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyAiReport}
              disabled={!gscData && !ga4Data}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40 text-xs font-bold text-neutral-800 dark:text-neutral-200 cursor-pointer"
            >
              {reportCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <ClipboardCopy className="w-3.5 h-3.5" />
              )}
              <span>{reportCopied ? 'Copied!' : 'Copy AI Report'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleGoogleSignIn(true)}
              disabled={isSigningIn}
              className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Switch Account
            </button>

            {!needsAuth && accessToken && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            )}
          </div>
        </div>

        {/* Google Sign-In Gate / Origin Diagnostics */}
        {needsAuth && (
          <div className="p-4 sm:p-5 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1 space-y-2">
                <div>
                  <p className="text-xs font-bold text-neutral-900 dark:text-white">
                    Connect Search Console &amp; Google Analytics
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Opens Google&apos;s account picker (<code>select_account</code>) so you can log in or switch to any Gmail. Leave hint blank to pick manually from all browser accounts.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="email"
                    value={preferredEmailHint}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPreferredEmailHint(val);
                      if (typeof window !== 'undefined') {
                        localStorage.setItem(PREF_EMAIL_HINT_KEY, val);
                      }
                    }}
                    placeholder="Optional Gmail hint (leave empty to choose any account)"
                    className="w-full sm:w-80 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {preferredEmailHint && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreferredEmailHint('');
                        if (typeof window !== 'undefined') {
                          localStorage.setItem(PREF_EMAIL_HINT_KEY, '');
                        }
                      }}
                      className="px-2.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-900 cursor-pointer"
                    >
                      Clear Hint
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleGoogleSignIn(false)}
                disabled={isSigningIn}
                className="inline-flex items-center justify-center gap-3 px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-100 text-neutral-900 border border-neutral-300 shadow-sm font-semibold text-sm transition-all disabled:opacity-60 cursor-pointer shrink-0"
                id="seo-google-signin-btn"
              >
                  {isSigningIn ? (
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                  ) : (
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="w-5 h-5 shrink-0"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  )}
                  <span>{isSigningIn ? 'Connecting...' : 'Sign in with Google'}</span>
                </button>
            </div>

            {authNotice && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authNotice}</span>
              </div>
            )}

            {/* Helpful origin_mismatch check info */}
            {currentOrigin && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 pt-2 border-t border-neutral-200/70 dark:border-neutral-800">
                <div className="space-y-0.5">
                  <p>
                    Authorized JavaScript Origin needed in Google Cloud OAuth Client (
                    <code className="font-mono">{activeOAuthClientId.slice(0, 22)}...</code>):{' '}
                    <code className="font-mono font-bold text-neutral-800 dark:text-neutral-200">
                      {currentOrigin}
                    </code>
                  </p>
                  <p className="text-[10px] text-neutral-400 dark:text-neutral-500">
                    If you get <code>Error 400: origin_mismatch</code> (showing Brave&apos;s default Gmail), add <code>{currentOrigin}</code> in your working Google Cloud OAuth Client ID and set <code>GOOGLE_OAUTH_CLIENT_ID</code> / <code>NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(currentOrigin);
                    setOriginCopied(true);
                    setTimeout(() => setOriginCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-white dark:hover:bg-neutral-900 font-semibold shrink-0 cursor-pointer"
                >
                  {originCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>{originCopied ? 'Copied Origin' : 'Copy Origin'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Shared Controls: Date Range Presets + Property Pickers + Platform Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          {/* Platform Switcher */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlatformTab('gsc')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                platformTab === 'gsc'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Google Search Console</span>
            </button>
            <button
              type="button"
              onClick={() => setPlatformTab('ga4')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                platformTab === 'ga4'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Google Analytics (GA4)</span>
            </button>
          </div>

          {/* 4 Date Presets + Live Refresh */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
              {SEO_RANGE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleRangeChange(preset.id)}
                  disabled={isFetchingGsc || isFetchingGa4}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    rangePreset === preset.id
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {accessToken && (
              <button
                type="button"
                onClick={() => {
                  const matchedGa4 = ga4Properties.find((p) => p.propertyId === selectedGa4Id);
                  void fetchBothReports(accessToken, selectedSiteUrl, matchedGa4, rangePreset);
                }}
                disabled={isDiscovering || isFetchingGsc || isFetchingGa4}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isDiscovering || isFetchingGsc || isFetchingGa4 ? 'animate-spin' : ''}`}
                />
                <span>Refresh Live</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {apiError && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{apiError}</span>
        </div>
      )}

      {/* ==================== GOOGLE SEARCH CONSOLE TAB ==================== */}
      {platformTab === 'gsc' && (
        <div className="space-y-4">
          {/* Property Selector */}
          {gscSites.length > 0 && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-300">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>Search Console Property:</span>
              </div>
              <select
                value={selectedSiteUrl}
                onChange={(e) => {
                  const nextUrl = e.target.value;
                  setSelectedSiteUrl(nextUrl);
                  if (accessToken && nextUrl) {
                    const matchedGa4 = ga4Properties.find((p) => p.propertyId === selectedGa4Id);
                    void fetchBothReports(accessToken, nextUrl, matchedGa4, rangePreset);
                  }
                }}
                className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-900 dark:text-white"
              >
                {gscSites.map((s) => (
                  <option key={s.siteUrl} value={s.siteUrl}>
                    {s.siteUrl} ({s.permissionLevel.replace('site', '')})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isFetchingGsc && !gscData && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse"
                />
              ))}
            </div>
          )}

          {!isFetchingGsc && !gscData && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-8 text-center space-y-2">
              <Search className="w-7 h-7 text-neutral-400 mx-auto" />
              <p className="text-sm font-bold text-neutral-900 dark:text-white">
                No Search Console Report Loaded Yet
              </p>
              <p className="text-xs text-neutral-500">
                Sign in with Google above to fetch live queries, pages, sitemaps, and index coverage.
              </p>
            </div>
          )}

          {gscData && (
            <>
              {/* GSC KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Total Clicks</p>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-1.5">
                    {fmtNum(gscData.totalClicks)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    {gscData.dateRange.startDate} → {gscData.dateRange.endDate}
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Total Impressions</p>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-1.5">
                    {fmtNum(gscData.totalImpressions)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    {fmtNum(gscData.rows.length)} queries tracked
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Average CTR</p>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-1.5">
                    {gscData.averageCtr}%
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    {fmtNum(gscData.pages.length)} ranking URLs
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Average Position</p>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-1.5">
                    #{gscData.averagePosition}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">{gscData.siteUrl}</p>
                </div>
              </div>

              {/* 7 GSC Sub-Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'queries', label: `Queries (${gscData.rows.length})`, icon: Search },
                  { id: 'pages', label: `Pages (${gscData.pages.length})`, icon: Layers },
                  { id: 'countries', label: 'Countries', icon: MapPin },
                  { id: 'devices', label: 'Devices', icon: MonitorSmartphone },
                  { id: 'dates', label: 'Daily Trend', icon: TrendingUp },
                  { id: 'sitemaps', label: 'Sitemaps & Appearance', icon: Globe },
                  { id: 'crawl-audit', label: 'Crawl & Index Audit', icon: ShieldAlert },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = gscSubTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGscSubTab(t.id as GscSubTab)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                          : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Sub-Tab Views */}
              {gscSubTab === 'queries' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={querySearch}
                        onChange={(e) => setQuerySearch(e.target.value)}
                        placeholder="Search queries..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      {(['impressions', 'clicks', 'ctr', 'position'] as const).map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setQuerySort(col)}
                          className={`px-2.5 py-1.5 rounded-lg font-bold capitalize cursor-pointer ${
                            querySort === col
                              ? 'bg-blue-600 text-white'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          {col}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto max-h-[520px]">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-white dark:bg-neutral-900">
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                          <th className="py-2.5 pr-4">Query</th>
                          <th className="py-2.5 px-3 text-right">Clicks</th>
                          <th className="py-2.5 px-3 text-right">Impressions</th>
                          <th className="py-2.5 px-3 text-right">CTR</th>
                          <th className="py-2.5 pl-3 text-right">Position</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {filteredQueries.slice(0, 200).map((q) => (
                          <tr key={q.query} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                            <td className="py-2.5 pr-4 font-medium text-neutral-900 dark:text-neutral-100">
                              {q.query}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold">{fmtNum(q.clicks)}</td>
                            <td className="py-2.5 px-3 text-right">{fmtNum(q.impressions)}</td>
                            <td className="py-2.5 px-3 text-right">{q.ctr}%</td>
                            <td className="py-2.5 pl-3 text-right font-bold text-blue-600">
                              #{q.position}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {gscSubTab === 'pages' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={gscPageSearch}
                      onChange={(e) => setGscPageSearch(e.target.value)}
                      placeholder="Filter ranking URLs..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="overflow-x-auto max-h-[520px]">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-white dark:bg-neutral-900">
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                          <th className="py-2.5 pr-4">Page URL</th>
                          <th className="py-2.5 px-3 text-right">Clicks</th>
                          <th className="py-2.5 px-3 text-right">Impressions</th>
                          <th className="py-2.5 px-3 text-right">CTR</th>
                          <th className="py-2.5 pl-3 text-right">Position</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {filteredGscPages.slice(0, 200).map((p) => (
                          <tr key={p.page} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                            <td className="py-2.5 pr-4 font-mono text-[11px] max-w-md truncate">
                              <a
                                href={p.page}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 hover:text-blue-600"
                              >
                                <span className="truncate max-w-md">{p.page}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                              </a>
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold">{fmtNum(p.clicks)}</td>
                            <td className="py-2.5 px-3 text-right">{fmtNum(p.impressions)}</td>
                            <td className="py-2.5 px-3 text-right">{p.ctr}%</td>
                            <td className="py-2.5 pl-3 text-right font-bold text-blue-600">
                              #{p.position}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {gscSubTab === 'countries' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                        <th className="py-2.5 pr-4">Country</th>
                        <th className="py-2.5 px-3 text-right">Clicks</th>
                        <th className="py-2.5 px-3 text-right">Impressions</th>
                        <th className="py-2.5 px-3 text-right">CTR</th>
                        <th className="py-2.5 pl-3 text-right">Position</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {gscData.countries.map((c) => (
                        <tr key={c.key}>
                          <td className="py-2.5 pr-4 font-bold uppercase">{c.key}</td>
                          <td className="py-2.5 px-3 text-right font-bold">{fmtNum(c.clicks)}</td>
                          <td className="py-2.5 px-3 text-right">{fmtNum(c.impressions)}</td>
                          <td className="py-2.5 px-3 text-right">{c.ctr}%</td>
                          <td className="py-2.5 pl-3 text-right">#{c.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {gscSubTab === 'devices' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                        <th className="py-2.5 pr-4">Device</th>
                        <th className="py-2.5 px-3 text-right">Clicks</th>
                        <th className="py-2.5 px-3 text-right">Impressions</th>
                        <th className="py-2.5 px-3 text-right">CTR</th>
                        <th className="py-2.5 pl-3 text-right">Position</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {gscData.devices.map((d) => (
                        <tr key={d.key}>
                          <td className="py-2.5 pr-4 font-bold uppercase">{d.key}</td>
                          <td className="py-2.5 px-3 text-right font-bold">{fmtNum(d.clicks)}</td>
                          <td className="py-2.5 px-3 text-right">{fmtNum(d.impressions)}</td>
                          <td className="py-2.5 px-3 text-right">{d.ctr}%</td>
                          <td className="py-2.5 pl-3 text-right">#{d.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {gscSubTab === 'dates' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                  <div className="h-44 flex items-end gap-[2px] overflow-x-auto">
                    {(() => {
                      const maxImp = Math.max(1, ...gscData.dates.map((d) => d.impressions));
                      return gscData.dates.map((d) => {
                        const pct = Math.max(4, Math.round((d.impressions / maxImp) * 100));
                        return (
                          <div
                            key={d.date}
                            className="flex-1 min-w-[4px] h-full flex items-end"
                            title={`${d.date}: ${d.clicks} clicks, ${d.impressions} imp, pos #${d.position}`}
                          >
                            <div
                              className="w-full rounded-t bg-blue-500/40 hover:bg-blue-600 transition-colors"
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                        );
                      });
                    })()}
                  </div>
                  <div className="overflow-x-auto max-h-72">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2 px-3 text-right">Clicks</th>
                          <th className="py-2 px-3 text-right">Impressions</th>
                          <th className="py-2 px-3 text-right">CTR</th>
                          <th className="py-2 pl-3 text-right">Position</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {[...gscData.dates].reverse().slice(0, 90).map((d) => (
                          <tr key={d.date}>
                            <td className="py-2 pr-4 font-mono">{d.date}</td>
                            <td className="py-2 px-3 text-right font-bold">{fmtNum(d.clicks)}</td>
                            <td className="py-2 px-3 text-right">{fmtNum(d.impressions)}</td>
                            <td className="py-2 px-3 text-right">{d.ctr}%</td>
                            <td className="py-2 pl-3 text-right">#{d.position}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {gscSubTab === 'sitemaps' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
                    <h3 className="text-sm font-bold">Sitemaps ({gscData.sitemaps.length})</h3>
                    {gscData.sitemaps.length === 0 ? (
                      <p className="text-xs text-neutral-500">No sitemaps found.</p>
                    ) : (
                      <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                        {gscData.sitemaps.map((sm) => (
                          <div key={sm.path} className="py-2.5 space-y-1">
                            <p className="font-mono font-semibold break-all">{sm.path}</p>
                            <p className="text-[11px] text-neutral-500">
                              Errors: {sm.errors || '0'} • Warnings: {sm.warnings || '0'}
                              {sm.lastDownloaded
                                ? ` • Last downloaded: ${new Date(sm.lastDownloaded).toLocaleDateString()}`
                                : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
                    <h3 className="text-sm font-bold">
                      Search Appearance ({gscData.searchAppearance.length})
                    </h3>
                    {gscData.searchAppearance.length === 0 ? (
                      <p className="text-xs text-neutral-500">No rich appearance breakdown returned.</p>
                    ) : (
                      <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                        {gscData.searchAppearance.map((sa) => (
                          <div key={sa.key} className="py-2.5 flex justify-between">
                            <span className="font-bold">{sa.key}</span>
                            <span className="text-neutral-500">
                              {fmtNum(sa.clicks)} clk / {fmtNum(sa.impressions)} imp
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {gscSubTab === 'crawl-audit' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                        Crawl &amp; Index Audit (URL Inspection + GSC CSV Import)
                      </h3>
                      <p className="text-xs text-neutral-500">
                        Inspects up to 200 URLs from ranking pages &amp; published prompts, or import a GSC Page Indexing CSV.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        ref={csvInputRef}
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsvUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => csvInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-bold cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Import GSC Indexing CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRunCrawlAudit}
                        disabled={!accessToken || !selectedSiteUrl || isInspecting}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        {isInspecting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isInspecting && inspectProgress
                            ? `Inspecting ${inspectProgress.checked}/${inspectProgress.total}...`
                            : 'Run Live URL Audit (200 URLs)'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {gscData.crawlAudit ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setAuditFilter('ALL')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                            auditFilter === 'ALL'
                              ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          All ({gscData.crawlAudit.totalChecked})
                        </button>
                        {Object.entries(gscData.crawlAudit.groups).map(([state, count]) => (
                          <button
                            key={state}
                            type="button"
                            onClick={() => setAuditFilter(state)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                              auditFilter === state
                                ? 'bg-blue-600 text-white'
                                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                            }`}
                          >
                            {state} ({count})
                          </button>
                        ))}
                      </div>

                      <div className="overflow-x-auto max-h-96">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                              <th className="py-2 pr-4">URL</th>
                              <th className="py-2 px-3">Coverage State</th>
                              <th className="py-2 px-3">Last Crawled</th>
                              <th className="py-2 pl-3">Verdict</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                            {filteredAuditItems.map((item, idx) => (
                              <tr key={`${item.url}-${idx}`}>
                                <td className="py-2 pr-4 font-mono text-[11px] max-w-md truncate">
                                  {item.url}
                                </td>
                                <td className="py-2 px-3 font-semibold">{item.coverageState}</td>
                                <td className="py-2 px-3 text-neutral-500">
                                  {item.lastCrawlTime
                                    ? new Date(item.lastCrawlTime).toLocaleDateString()
                                    : '—'}
                                </td>
                                <td className="py-2 pl-3 font-bold">{item.verdict || item.source}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <p className="py-6 text-center text-xs text-neutral-500">
                      Run a live URL inspection audit or upload a GSC Page Indexing CSV to group indexed vs non-indexed URLs.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ==================== GOOGLE ANALYTICS (GA4) TAB ==================== */}
      {platformTab === 'ga4' && (
        <div className="space-y-4">
          {ga4Properties.length > 0 && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-300">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                <span>GA4 Property:</span>
              </div>
              <select
                value={selectedGa4Id}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedGa4Id(nextId);
                  if (accessToken && nextId) {
                    const matched = ga4Properties.find((p) => p.propertyId === nextId);
                    void fetchBothReports(accessToken, selectedSiteUrl, matched, rangePreset);
                  }
                }}
                className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-900 dark:text-white"
              >
                {ga4Properties.map((p) => (
                  <option key={p.propertyId} value={p.propertyId}>
                    {p.displayName} (ID {p.propertyId} — {p.accountName})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isFetchingGa4 && !ga4Data && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse"
                />
              ))}
            </div>
          )}

          {!isFetchingGa4 && !ga4Data && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-8 text-center space-y-2">
              <BarChart3 className="w-7 h-7 text-neutral-400 mx-auto" />
              <p className="text-sm font-bold text-neutral-900 dark:text-white">
                No GA4 Report Loaded Yet
              </p>
              <p className="text-xs text-neutral-500">
                Sign in with Google above to load your GA4 active users, sessions, engagement time, and realtime users.
              </p>
            </div>
          )}

          {ga4Data && (
            <>
              {/* GA4 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Active Users</p>
                  <p className="text-2xl font-extrabold mt-1.5">
                    {fmtNum(ga4Data.totals.activeUsers)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    New: {fmtNum(ga4Data.totals.newUsers)}
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Sessions</p>
                  <p className="text-2xl font-extrabold mt-1.5">
                    {fmtNum(ga4Data.totals.sessions)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Engaged: {fmtNum(ga4Data.totals.engagedSessions)}
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Page Views</p>
                  <p className="text-2xl font-extrabold mt-1.5">
                    {fmtNum(ga4Data.totals.pageViews)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Bounce: {ga4Data.totals.bounceRate}%
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <p className="text-xs font-semibold text-neutral-500">Engagement Rate</p>
                  <p className="text-2xl font-extrabold mt-1.5">
                    {ga4Data.totals.engagementRate}%
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Avg/user: {fmtDuration(ga4Data.totals.avgEngagementTimePerUser)}
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                    <Radio className="w-3.5 h-3.5" />
                    <span>Realtime Active</span>
                  </div>
                  <p className="text-2xl font-extrabold mt-1.5">
                    {fmtNum(ga4Data.totals.realtimeActiveUsers)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">Last 30 minutes</p>
                </div>
              </div>

              {/* 5 GA4 Sub-Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'sources', label: 'Traffic Sources', icon: Users },
                  { id: 'pages', label: `Top Pages (${ga4Data.pages.length})`, icon: Layers },
                  { id: 'countries', label: 'Countries', icon: MapPin },
                  { id: 'devices', label: 'Devices', icon: MonitorSmartphone },
                  { id: 'dates', label: 'Daily Trend', icon: TrendingUp },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = ga4SubTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGa4SubTab(t.id as Ga4SubTab)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                          : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {ga4SubTab === 'sources' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                        <th className="py-2.5 pr-4">Channel Group</th>
                        <th className="py-2.5 px-3">Source / Medium</th>
                        <th className="py-2.5 px-3 text-right">Sessions</th>
                        <th className="py-2.5 px-3 text-right">Users</th>
                        <th className="py-2.5 pl-3 text-right">Eng. Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {ga4Data.sources.map((s, idx) => (
                        <tr key={`${s.channelGroup}-${s.sourceMedium}-${idx}`}>
                          <td className="py-2.5 pr-4 font-bold">{s.channelGroup}</td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">{s.sourceMedium}</td>
                          <td className="py-2.5 px-3 text-right font-bold">{fmtNum(s.sessions)}</td>
                          <td className="py-2.5 px-3 text-right">{fmtNum(s.activeUsers)}</td>
                          <td className="py-2.5 pl-3 text-right">{s.engagementRate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {ga4SubTab === 'pages' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ga4PageSearch}
                      onChange={(e) => setGa4PageSearch(e.target.value)}
                      placeholder="Filter page paths or titles..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="overflow-x-auto max-h-[520px]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                          <th className="py-2.5 pr-4">Page</th>
                          <th className="py-2.5 px-3 text-right">Page Views</th>
                          <th className="py-2.5 px-3 text-right">Users</th>
                          <th className="py-2.5 px-3 text-right">Eng. Rate</th>
                          <th className="py-2.5 pl-3 text-right">Avg Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {filteredGa4Pages.slice(0, 200).map((p, idx) => (
                          <tr key={`${p.pagePath}-${idx}`}>
                            <td className="py-2.5 pr-4 max-w-md">
                              <p className="font-mono text-[11px] font-bold truncate">{p.pagePath}</p>
                              <p className="text-[11px] text-neutral-500 truncate">{p.pageTitle}</p>
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold">{fmtNum(p.pageViews)}</td>
                            <td className="py-2.5 px-3 text-right">{fmtNum(p.activeUsers)}</td>
                            <td className="py-2.5 px-3 text-right">{p.engagementRate}%</td>
                            <td className="py-2.5 pl-3 text-right">{fmtDuration(p.avgSessionDuration)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {ga4SubTab === 'countries' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                        <th className="py-2.5 pr-4">Country</th>
                        <th className="py-2.5 px-3 text-right">Sessions</th>
                        <th className="py-2.5 px-3 text-right">Active Users</th>
                        <th className="py-2.5 pl-3 text-right">Page Views</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {ga4Data.countries.map((c) => (
                        <tr key={c.key}>
                          <td className="py-2.5 pr-4 font-bold">{c.key}</td>
                          <td className="py-2.5 px-3 text-right font-bold">{fmtNum(c.sessions)}</td>
                          <td className="py-2.5 px-3 text-right">{fmtNum(c.activeUsers)}</td>
                          <td className="py-2.5 pl-3 text-right">{fmtNum(c.pageViews)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {ga4SubTab === 'devices' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                        <th className="py-2.5 pr-4">Device Category</th>
                        <th className="py-2.5 px-3 text-right">Sessions</th>
                        <th className="py-2.5 px-3 text-right">Active Users</th>
                        <th className="py-2.5 pl-3 text-right">Page Views</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {ga4Data.devices.map((d) => (
                        <tr key={d.key}>
                          <td className="py-2.5 pr-4 font-bold capitalize">{d.key}</td>
                          <td className="py-2.5 px-3 text-right font-bold">{fmtNum(d.sessions)}</td>
                          <td className="py-2.5 px-3 text-right">{fmtNum(d.activeUsers)}</td>
                          <td className="py-2.5 pl-3 text-right">{fmtNum(d.pageViews)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {ga4SubTab === 'dates' && (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                        <th className="py-2.5 pr-4">Date</th>
                        <th className="py-2.5 px-3 text-right">Active Users</th>
                        <th className="py-2.5 px-3 text-right">Sessions</th>
                        <th className="py-2.5 px-3 text-right">Page Views</th>
                        <th className="py-2.5 pl-3 text-right">Eng. Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {[...ga4Data.dates].reverse().map((d) => (
                        <tr key={d.date}>
                          <td className="py-2 pr-4 font-mono">{d.date}</td>
                          <td className="py-2 px-3 text-right font-bold">{fmtNum(d.activeUsers)}</td>
                          <td className="py-2 px-3 text-right">{fmtNum(d.sessions)}</td>
                          <td className="py-2 px-3 text-right">{fmtNum(d.pageViews)}</td>
                          <td className="py-2 pl-3 text-right">{d.engagementRate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
