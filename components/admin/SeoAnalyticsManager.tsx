'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  MapPin,
  MonitorSmartphone,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  clearCachedSeoAccessToken,
  getCachedSeoAccessToken,
  signInWithGoogleForSeo,
  signOutSeoGoogle,
} from '@/lib/google-seo-auth';
import type {
  Ga4PropertyEntry,
  GscSiteEntry,
  SeoAnalyticsSnapshot,
} from '@/types/seo-analytics';

const PREF_SITE_KEY = 'zeena_seo_pref_site_url';
const PREF_GA4_KEY = 'zeena_seo_pref_ga4_id';
const PREF_DAYS_KEY = 'zeena_seo_pref_days';
const PREF_EMAIL_HINT_KEY = 'zeena_seo_pref_email_hint';

interface GitHubRepoStatus {
  configured: boolean;
  owner: string;
  repo: string;
  branch: string;
  snapshotPath: string;
  serviceAccount?: {
    configured: boolean;
    clientEmail: string | null;
  };
  existingSummary: {
    generatedAt: string;
    siteUrl: string;
    ga4PropertyId: string | null;
    ga4PropertyName: string | null;
    dateRange: { startDate: string; endDate: string; days: number };
    queriesCount: number;
    pagesCount: number;
  } | null;
}

type DashboardTab = 'overview' | 'queries' | 'pages' | 'audience';

function formatNumber(n: number | undefined | null): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0';
  return n.toLocaleString();
}

function formatDuration(seconds: number | undefined | null): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '0s';
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function calcDeltaPercent(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export const SeoAnalyticsManager = () => {
  const { showToast } = useApp();

  // Auth state (100% Firebase-free: Server Service Account or in-memory GIS OAuth token)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [authMode, setAuthMode] = useState<'none' | 'oauth' | 'service-account'>('none');
  const [serviceAccountEmail, setServiceAccountEmail] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [showServiceAccountGuide, setShowServiceAccountGuide] = useState(false);
  const [googleEmailHint, setGoogleEmailHint] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(PREF_EMAIL_HINT_KEY) || '';
  });

  // Properties & controls
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [sites, setSites] = useState<GscSiteEntry[]>([]);
  const [ga4Properties, setGa4Properties] = useState<Ga4PropertyEntry[]>([]);
  const [selectedSiteUrl, setSelectedSiteUrl] = useState<string>('');
  const [selectedGa4Id, setSelectedGa4Id] = useState<string>('');
  const [days, setDays] = useState<number>(() => {
    if (typeof window === 'undefined') return 90;
    const saved = Number(localStorage.getItem(PREF_DAYS_KEY));
    return saved === 7 || saved === 28 || saved === 90 ? saved : 90;
  });
  const [discoveryWarnings, setDiscoveryWarnings] = useState<string[]>([]);

  // Live fetched snapshot state
  const [isFetchingData, setIsFetchingData] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetchWarnings, setFetchWarnings] = useState<string[]>([]);
  const [snapshot, setSnapshot] = useState<SeoAnalyticsSnapshot | null>(null);

  // GitHub sync state
  const [githubStatus, setGithubStatus] = useState<GitHubRepoStatus | null>(null);
  const [isConfirmPushOpen, setIsConfirmPushOpen] = useState(false);
  const [customCommitMsg, setCustomCommitMsg] = useState('');
  const [isPushingGitHub, setIsPushingGitHub] = useState(false);
  const [lastPushCommit, setLastPushCommit] = useState<string | null>(null);

  // Table & tab UI state
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [queryFilter, setQueryFilter] = useState('');
  const [querySort, setQuerySort] = useState<'clicks' | 'impressions' | 'ctr' | 'position'>('impressions');
  const [pageFilter, setPageFilter] = useState('');
  const [pageSource, setPageSource] = useState<'gsc' | 'ga4'>('gsc');

  const loadGitHubStatus = useCallback(async (): Promise<GitHubRepoStatus | null> => {
    try {
      const res = await fetch(`/api/admin/google-seo/sync-github?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data: GitHubRepoStatus = await res.json();
        setGithubStatus(data);
        return data;
      }
    } catch {
      // Non-blocking status check
    }
    return null;
  }, []);

  const handleAuthExpired = useCallback((message?: string) => {
    clearCachedSeoAccessToken();
    setAccessToken(null);
    setAuthMode('none');
    setNeedsAuth(true);
    setAuthNotice(
      message || 'Your Google API session expired. Please sign in with Google again to continue.'
    );
  }, []);

  const fetchLiveMetrics = useCallback(
    async (
      tokenToUse: string | null,
      siteUrlToUse: string,
      ga4IdToUse: string,
      daysToUse: number
    ) => {
      if (!siteUrlToUse) return;
      setIsFetchingData(true);
      setFetchError(null);
      setFetchWarnings([]);
      setLastPushCommit(null);

      try {
        const matchedGa4 = ga4Properties.find((p) => p.propertyId === ga4IdToUse);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (tokenToUse) {
          headers.Authorization = `Bearer ${tokenToUse}`;
        }

        const res = await fetch('/api/admin/google-seo/fetch', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            siteUrl: siteUrlToUse,
            ga4PropertyId: ga4IdToUse || undefined,
            ga4PropertyName: matchedGa4?.displayName || undefined,
            days: daysToUse,
          }),
          cache: 'no-store',
        });

        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          handleAuthExpired(data?.error);
          return;
        }

        if (!res.ok || !data?.success || !data?.snapshot) {
          setFetchError(data?.error || `Failed to fetch GSC/GA4 telemetry (HTTP ${res.status}).`);
          return;
        }

        setSnapshot(data.snapshot);
        if (Array.isArray(data.warnings) && data.warnings.length > 0) {
          setFetchWarnings(data.warnings);
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem(PREF_SITE_KEY, siteUrlToUse);
          if (ga4IdToUse) localStorage.setItem(PREF_GA4_KEY, ga4IdToUse);
          localStorage.setItem(PREF_DAYS_KEY, String(daysToUse));
        }

        showToast('Live Google Search Console & Analytics data loaded!');
      } catch (err: any) {
        setFetchError(err?.message || 'Network error while fetching live SEO telemetry.');
      } finally {
        setIsFetchingData(false);
      }
    },
    [ga4Properties, handleAuthExpired, showToast]
  );

  const discoverProperties = useCallback(
    async (tokenToUse: string | null, autoFetchFirst = true) => {
      setIsDiscovering(true);
      setFetchError(null);
      setDiscoveryWarnings([]);

      try {
        const headers: Record<string, string> = {};
        if (tokenToUse) {
          headers.Authorization = `Bearer ${tokenToUse}`;
        }

        const res = await fetch('/api/admin/google-seo/discover', {
          headers,
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));

        if (res.status === 401) {
          handleAuthExpired(data?.error);
          return;
        }

        if (!res.ok || !data?.success) {
          setFetchError(data?.error || 'Could not list Search Console or Analytics properties.');
          return;
        }

        const discoveredSites: GscSiteEntry[] = Array.isArray(data.sites) ? data.sites : [];
        const discoveredGa4: Ga4PropertyEntry[] = Array.isArray(data.ga4Properties)
          ? data.ga4Properties
          : [];

        setSites(discoveredSites);
        setGa4Properties(discoveredGa4);
        if (Array.isArray(data.warnings)) {
          setDiscoveryWarnings(data.warnings);
        }

        const savedSite = typeof window !== 'undefined' ? localStorage.getItem(PREF_SITE_KEY) : null;
        const savedGa4 = typeof window !== 'undefined' ? localStorage.getItem(PREF_GA4_KEY) : null;

        const bestSite =
          discoveredSites.find((s) => s.siteUrl === savedSite)?.siteUrl ||
          discoveredSites.find((s) => s.siteUrl.toLowerCase().includes('zeenaprompt'))?.siteUrl ||
          discoveredSites[0]?.siteUrl ||
          '';

        const bestGa4 =
          discoveredGa4.find((p) => p.propertyId === savedGa4)?.propertyId ||
          discoveredGa4.find((p) => p.displayName.toLowerCase().includes('zeenaprompt'))?.propertyId ||
          discoveredGa4[0]?.propertyId ||
          '';

        setSelectedSiteUrl(bestSite);
        setSelectedGa4Id(bestGa4);

        if (autoFetchFirst && bestSite) {
          await fetchLiveMetrics(tokenToUse, bestSite, bestGa4, days);
        }
      } catch (err: any) {
        setFetchError(err?.message || 'Failed to discover Google properties.');
      } finally {
        setIsDiscovering(false);
      }
    },
    [days, fetchLiveMetrics, handleAuthExpired]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const status = await loadGitHubStatus();
      if (!active) return;

      if (status?.serviceAccount?.configured) {
        setAuthMode('service-account');
        setServiceAccountEmail(status.serviceAccount.clientEmail);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void discoverProperties(null, true);
        return;
      }

      const memToken = getCachedSeoAccessToken();
      if (memToken) {
        setAuthMode('oauth');
        setAccessToken(memToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void discoverProperties(memToken, true);
        return;
      }

      setAuthMode('none');
      setNeedsAuth(true);
      setIsCheckingAuth(false);
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleSignIn = async (forceAccountChooser = false) => {
    setIsSigningIn(true);
    setAuthNotice(null);
    setFetchError(null);
    try {
      const cleanEmailHint = googleEmailHint.trim();
      if (typeof window !== 'undefined') {
        if (cleanEmailHint) {
          localStorage.setItem(PREF_EMAIL_HINT_KEY, cleanEmailHint);
        } else {
          localStorage.removeItem(PREF_EMAIL_HINT_KEY);
        }
      }
      const { accessToken: freshToken } = await signInWithGoogleForSeo({
        loginHint: cleanEmailHint || undefined,
        forceAccountChooser,
      });
      setAccessToken(freshToken);
      setAuthMode('oauth');
      setNeedsAuth(false);
      await discoverProperties(freshToken, true);
    } catch (err: any) {
      setAuthNotice(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleDisconnect = async () => {
    await signOutSeoGoogle();
    setAccessToken(null);
    setAuthMode('none');
    setNeedsAuth(true);
    setSites([]);
    setGa4Properties([]);
    setSnapshot(null);
    setFetchError(null);
    setAuthNotice(null);
  };

  const handleConfirmPushToGitHub = async () => {
    if (!snapshot || isPushingGitHub) return;
    setIsPushingGitHub(true);
    try {
      const res = await fetch('/api/admin/google-seo/sync-github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          snapshot,
          message: customCommitMsg.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        showToast(data?.error || 'Failed to push snapshot to GitHub.');
        return;
      }
      setLastPushCommit(data.commitSha || 'committed');
      setIsConfirmPushOpen(false);
      setCustomCommitMsg('');
      showToast(data.message || 'SEO snapshot pushed to GitHub successfully!');
      await loadGitHubStatus();
    } catch (err: any) {
      showToast(err?.message || 'Network error pushing snapshot to GitHub.');
    } finally {
      setIsPushingGitHub(false);
    }
  };

  const handleDownloadSnapshotJson = () => {
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seo-analytics-snapshot-${snapshot.dateRange.endDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded seo-analytics-snapshot.json');
  };

  const filteredQueries = useMemo(() => {
    if (!snapshot?.gsc?.topQueries) return [];
    const term = queryFilter.trim().toLowerCase();
    const base = term
      ? snapshot.gsc.topQueries.filter((q) => q.query.toLowerCase().includes(term))
      : snapshot.gsc.topQueries;

    return [...base].sort((a, b) => {
      if (querySort === 'position') return a.position - b.position;
      return b[querySort] - a[querySort];
    });
  }, [snapshot, queryFilter, querySort]);

  const filteredGscPages = useMemo(() => {
    if (!snapshot?.gsc?.topPages) return [];
    const term = pageFilter.trim().toLowerCase();
    return term
      ? snapshot.gsc.topPages.filter((p) => p.page.toLowerCase().includes(term))
      : snapshot.gsc.topPages;
  }, [snapshot, pageFilter]);

  const filteredGa4Pages = useMemo(() => {
    if (!snapshot?.ga4?.topPages) return [];
    const term = pageFilter.trim().toLowerCase();
    return term
      ? snapshot.ga4.topPages.filter(
          (p) =>
            p.pagePath.toLowerCase().includes(term) ||
            p.pageTitle.toLowerCase().includes(term)
        )
      : snapshot.ga4.topPages;
  }, [snapshot, pageFilter]);

  // 1. Initial Auth Check State
  if (isCheckingAuth) {
    return (
      <div className="p-6 sm:p-8 max-w-6xl mx-auto">
        <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 p-10 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          <p className="text-sm font-semibold text-neutral-600 dark:text-neutral-300">
            Checking Google Search Console &amp; Analytics connection...
          </p>
        </div>
      </div>
    );
  }

  // 2. Signed-Out Connect Landing Screen (no fake/mock data)
  if (needsAuth) {
    return (
      <div className="p-4 sm:p-8 max-w-4xl mx-auto">
        <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-10 space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/70 text-blue-700 dark:text-blue-300 text-xs font-bold">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>GSC + GA4 Live SEO Sync</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
                  Connect Google Search Console &amp; Google Analytics
                </h1>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Sign in with the Google account that owns your Search Console property and GA4 property.
                  You can inspect live search queries, CTR gaps, landing page views, and push a daily{' '}
                  <code className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-xs font-mono">
                    data/seo-analytics-snapshot.json
                  </code>{' '}
                  directly to GitHub for AI SEO planning &amp; core-update defense.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 space-y-1.5">
                <Search className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-bold text-neutral-900 dark:text-white">
                  Google Search Console
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Reads live clicks, impressions, CTR, positions, top 1,000 queries, pages, and sitemaps.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 space-y-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <p className="text-xs font-bold text-neutral-900 dark:text-white">
                  Google Analytics (GA4)
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Reads active users, sessions, engagement rate, top pages, and organic traffic channels.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 space-y-1.5">
                <UploadCloud className="w-4 h-4 text-indigo-600" />
                <p className="text-xs font-bold text-neutral-900 dark:text-white">
                  1-Click GitHub Snapshot
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Commits fresh live telemetry to{' '}
                  <span className="font-mono">{githubStatus?.repo || 'Mustafa584777/AI-Khabar'}</span>{' '}
                  for instant analysis.
                </p>
              </div>
            </div>

            {authNotice && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p>{authNotice}</p>
                  {typeof window !== 'undefined' && (
                    <p className="text-[11px] opacity-80">
                      Current origin:{' '}
                      <code className="font-mono">{window.location.origin}</code> — if Google OAuth
                      shows an origin error on a custom domain, add this origin in Google Cloud
                      Console or enable Zero-Login Server Mode below.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Google Account Email (Optional — leave blank to pick account manually in pop-up)
              </label>
              <input
                type="email"
                value={googleEmailHint}
                onChange={(e) => setGoogleEmailHint(e.target.value)}
                placeholder="e.g. iphone15covers@gmail.com"
                className="w-full sm:max-w-sm px-3.5 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-900 dark:text-white"
                id="seo-google-email-hint"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleGoogleSignIn(false)}
                  disabled={isSigningIn}
                  className="inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-300 shadow-sm font-semibold text-sm transition-all disabled:opacity-60 cursor-pointer"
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
                  <span>{isSigningIn ? 'Connecting to Google...' : 'Sign in with Google'}</span>
                </button>

                {googleEmailHint.trim() && (
                  <button
                    type="button"
                    onClick={() => handleGoogleSignIn(true)}
                    disabled={isSigningIn}
                    className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    Choose Another Account
                  </button>
                )}
              </div>

              {githubStatus?.existingSummary && (
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  Last GitHub snapshot:{' '}
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                    {new Date(githubStatus.existingSummary.generatedAt).toLocaleDateString()}
                  </span>{' '}
                  ({githubStatus.existingSummary.siteUrl})
                </div>
              )}
            </div>

            {/* Optional Zero-Login Server Mode (Google Service Account) */}
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setShowServiceAccountGuide((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                <span>Optional: Zero-Login Mode via Google Service Account (No Pop-up Needed)</span>
                {showServiceAccountGuide ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showServiceAccountGuide && (
                <div className="mt-3 p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-400 space-y-2">
                  <p className="font-bold text-neutral-900 dark:text-white">
                    1-Click Popup-Free Setup (Works on any domain including zeenaprompt.com):
                  </p>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      In Google Cloud Console, enable <strong>Google Search Console API</strong>,{' '}
                      <strong>Google Analytics Admin API</strong>, and{' '}
                      <strong>Google Analytics Data API</strong>.
                    </li>
                    <li>
                      Create a <strong>Service Account</strong> &amp; download its JSON key.
                    </li>
                    <li>
                      Add the Service Account email (e.g.{' '}
                      <code className="font-mono">seo-bot@....iam.gserviceaccount.com</code>) as a{' '}
                      <strong>Restricted User</strong> in Search Console and{' '}
                      <strong>Viewer</strong> in GA4.
                    </li>
                    <li>
                      Add <code className="font-mono">GOOGLE_SERVICE_ACCOUNT_JSON</code> (or{' '}
                      <code className="font-mono">GOOGLE_SERVICE_ACCOUNT_EMAIL</code> +{' '}
                      <code className="font-mono">GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY</code>) to
                      Cloudflare Workers Secrets / <code className="font-mono">.env.local</code>.
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Authenticated Workspace
  const maxDailyImpressions = snapshot
    ? Math.max(1, ...snapshot.gsc.dailyChart.map((d) => d.impressions))
    : 1;
  const clicksDelta = snapshot
    ? calcDeltaPercent(snapshot.gsc.recent7dTotals.clicks, snapshot.gsc.previous7dTotals.clicks)
    : null;
  const impressionsDelta = snapshot
    ? calcDeltaPercent(
        snapshot.gsc.recent7dTotals.impressions,
        snapshot.gsc.previous7dTotals.impressions
      )
    : null;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Top Control Bar */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
                Live Search Console &amp; GA4 Telemetry
              </h1>
              {authMode === 'service-account' ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Service Account{serviceAccountEmail ? `: ${serviceAccountEmail}` : ''}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Google OAuth Connected</span>
                </span>
              )}
              {lastPushCommit && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-mono font-bold">
                  GitHub: {lastPushCommit.slice(0, 7)}
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Fetch real-time Search Console + Google Analytics data and commit{' '}
              <code className="font-mono text-[11px]">data/seo-analytics-snapshot.json</code> to{' '}
              <span className="font-semibold">
                {githubStatus?.owner || 'Mustafa584777'}/{githubStatus?.repo || 'AI-Khabar'}
              </span>
              .
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleGoogleSignIn(true)}
              disabled={isSigningIn}
              className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            >
              {authMode === 'service-account' ? 'Use Google Sign-In Instead' : 'Switch Google Account'}
            </button>
            {authMode === 'oauth' && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            )}
          </div>
        </div>

        {/* Selectors + Actions */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <div className="md:col-span-4 space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Search Console Property
            </label>
            <select
              value={selectedSiteUrl}
              onChange={(e) => setSelectedSiteUrl(e.target.value)}
              disabled={isDiscovering || sites.length === 0}
              className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-900 dark:text-white"
            >
              {sites.length === 0 ? (
                <option value="">
                  {isDiscovering ? 'Loading Search Console properties...' : 'No Search Console sites found'}
                </option>
              ) : (
                sites.map((s) => (
                  <option key={s.siteUrl} value={s.siteUrl}>
                    {s.siteUrl} ({s.permissionLevel.replace('site', '')})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Google Analytics (GA4) Property
            </label>
            <select
              value={selectedGa4Id}
              onChange={(e) => setSelectedGa4Id(e.target.value)}
              disabled={isDiscovering}
              className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-900 dark:text-white"
            >
              <option value="">Skip GA4 (Search Console only)</option>
              {ga4Properties.map((p) => (
                <option key={p.propertyId} value={p.propertyId}>
                  {p.displayName} — ID {p.propertyId} ({p.accountName})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Date Range
            </label>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-900 dark:text-white"
            >
              <option value={7}>Last 7 days</option>
              <option value={28}>Last 28 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>

          <div className="md:col-span-2 flex gap-2">
            <button
              type="button"
              onClick={() =>
                selectedSiteUrl &&
                fetchLiveMetrics(
                  authMode === 'service-account' ? null : accessToken,
                  selectedSiteUrl,
                  selectedGa4Id,
                  days
                )
              }
              disabled={
                (authMode !== 'service-account' && !accessToken) ||
                !selectedSiteUrl ||
                isFetchingData ||
                isDiscovering
              }
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
              id="seo-fetch-live-btn"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetchingData ? 'animate-spin' : ''}`} />
              <span>{isFetchingData ? 'Fetching...' : 'Fetch Live'}</span>
            </button>
          </div>
        </div>

        {/* Action Strip when Snapshot Exists */}
        {snapshot && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-3 flex-wrap">
              <span>
                Range:{' '}
                <strong className="text-neutral-900 dark:text-neutral-200">
                  {snapshot.dateRange.startDate} → {snapshot.dateRange.endDate}
                </strong>
              </span>
              <span>•</span>
              <span>
                Queries:{' '}
                <strong className="text-neutral-900 dark:text-neutral-200">
                  {formatNumber(snapshot.gsc.topQueries.length)}
                </strong>
              </span>
              <span>•</span>
              <span>
                Pages:{' '}
                <strong className="text-neutral-900 dark:text-neutral-200">
                  {formatNumber(snapshot.gsc.topPages.length)}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleDownloadSnapshotJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download JSON</span>
              </button>

              <button
                type="button"
                onClick={() => setIsConfirmPushOpen(true)}
                disabled={isPushingGitHub || !githubStatus?.configured}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                id="seo-push-github-btn"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Push Snapshot to GitHub</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Warnings & Errors */}
      {(discoveryWarnings.length > 0 || fetchWarnings.length > 0) && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs space-y-1">
          {[...discoveryWarnings, ...fetchWarnings].map((w, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {fetchError && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Google API Notice</p>
              <p>{fetchError}</p>
            </div>
          </div>
          {(authMode === 'service-account' || accessToken) && selectedSiteUrl && (
            <button
              type="button"
              onClick={() =>
                fetchLiveMetrics(
                  authMode === 'service-account' ? null : accessToken,
                  selectedSiteUrl,
                  selectedGa4Id,
                  days
                )
              }
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold shrink-0"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Loading Skeletons */}
      {(isDiscovering || isFetchingData) && !snapshot && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse p-4"
              />
            ))}
          </div>
          <div className="h-64 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse" />
        </div>
      )}

      {/* Empty State when discovered 0 sites */}
      {!isDiscovering && !isFetchingData && sites.length === 0 && !fetchError && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-8 text-center space-y-2">
          <Globe className="w-8 h-8 text-neutral-400 mx-auto" />
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
            No Search Console Properties Found
          </h3>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            This Google account does not have verified properties in Google Search Console yet, or
            the Search Console API needs to be enabled in Google Cloud Console.
          </p>
        </div>
      )}

      {/* Live Data Dashboard */}
      {snapshot && (
        <>
          {/* Sub-Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'overview', label: 'Overview & Opportunities', icon: Sparkles },
              {
                id: 'queries',
                label: `Top Queries (${snapshot.gsc.topQueries.length})`,
                icon: Search,
              },
              {
                id: 'pages',
                label: `Pages & Sitemaps (${snapshot.gsc.topPages.length})`,
                icon: Layers,
              },
              { id: 'audience', label: 'Traffic, Geo & Devices', icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as DashboardTab)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 shadow-sm'
                      : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* GSC KPI Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
                    <span>Search Clicks</span>
                    {clicksDelta !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-bold ${
                          clicksDelta >= 0 ? 'text-emerald-600' : 'text-red-500'
                        }`}
                      >
                        {clicksDelta >= 0 ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {clicksDelta >= 0 ? '+' : ''}
                        {clicksDelta}% (7d)
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                    {formatNumber(snapshot.gsc.totals.clicks)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Last 7d: {formatNumber(snapshot.gsc.recent7dTotals.clicks)} clicks
                  </p>
                </div>

                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
                    <span>Search Impressions</span>
                    {impressionsDelta !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-bold ${
                          impressionsDelta >= 0 ? 'text-emerald-600' : 'text-red-500'
                        }`}
                      >
                        {impressionsDelta >= 0 ? '+' : ''}
                        {impressionsDelta}% (7d)
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                    {formatNumber(snapshot.gsc.totals.impressions)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Last 7d: {formatNumber(snapshot.gsc.recent7dTotals.impressions)} impr.
                  </p>
                </div>

                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <div className="text-xs font-semibold text-neutral-500">Average CTR</div>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                    {snapshot.gsc.totals.ctr}%
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Last 7d: {snapshot.gsc.recent7dTotals.ctr}%
                  </p>
                </div>

                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <div className="text-xs font-semibold text-neutral-500">Avg. Position</div>
                  <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                    #{snapshot.gsc.totals.position}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Last 7d: #{snapshot.gsc.recent7dTotals.position}
                  </p>
                </div>
              </div>

              {/* GA4 KPI Row */}
              {snapshot.ga4 && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/50 p-4">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      GA4 Active Users
                    </div>
                    <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                      {formatNumber(snapshot.ga4.totals.activeUsers)}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">
                      New users: {formatNumber(snapshot.ga4.totals.newUsers)}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/50 p-4">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      GA4 Sessions
                    </div>
                    <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                      {formatNumber(snapshot.ga4.totals.sessions)}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Bounce rate: {snapshot.ga4.totals.bounceRate}%
                    </p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/50 p-4">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Pageviews
                    </div>
                    <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                      {formatNumber(snapshot.ga4.totals.screenPageViews)}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Pages/session:{' '}
                      {snapshot.ga4.totals.sessions > 0
                        ? (
                            snapshot.ga4.totals.screenPageViews / snapshot.ga4.totals.sessions
                          ).toFixed(2)
                        : '0'}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/50 p-4">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Engagement Rate
                    </div>
                    <p className="text-2xl font-extrabold text-neutral-900 dark:text-white mt-2">
                      {snapshot.ga4.totals.engagementRate}%
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Avg time: {formatDuration(snapshot.ga4.totals.averageSessionDuration)}
                    </p>
                  </div>
                </div>
              )}

              {/* Daily Search Trend Bars */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Daily Search Impressions &amp; Clicks ({snapshot.gsc.dailyChart.length} days)
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Blue bar = Impressions, Emerald overlay = Clicks
                    </p>
                  </div>
                </div>

                {snapshot.gsc.dailyChart.length === 0 ? (
                  <div className="py-10 text-center text-xs text-neutral-500">
                    No daily Search Console data returned for this date range.
                  </div>
                ) : (
                  <div className="h-44 flex items-end gap-[2px] pt-4 overflow-x-auto">
                    {snapshot.gsc.dailyChart.map((d) => {
                      const impPct = Math.max(4, Math.round((d.impressions / maxDailyImpressions) * 100));
                      const clkPct = d.impressions > 0
                        ? Math.min(impPct, Math.max(d.clicks > 0 ? 4 : 0, Math.round((d.clicks / maxDailyImpressions) * 100 * 8)))
                        : 0;
                      return (
                        <div
                          key={d.date}
                          className="group relative flex-1 min-w-[4px] h-full flex flex-col justify-end"
                          title={`${d.date}: ${d.clicks} clicks, ${d.impressions} impressions (CTR ${d.ctr}%, Pos #${d.position})`}
                        >
                          <div
                            className="w-full rounded-t bg-blue-500/25 dark:bg-blue-500/35 relative transition-colors group-hover:bg-blue-500/50"
                            style={{ height: `${impPct}%` }}
                          >
                            {clkPct > 0 && (
                              <div
                                className="absolute bottom-0 left-0 right-0 rounded-t bg-emerald-500"
                                style={{ height: `${Math.min(100, Math.round((clkPct / impPct) * 100))}%` }}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Actionable SEO Opportunity Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-blue-600" />
                      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                        Striking Distance Keywords (Pos 4–20)
                      </h3>
                    </div>
                    <span className="text-[11px] font-bold text-neutral-500">
                      {snapshot.insights.strikingDistanceQueries.length} found
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    Queries already close to Page 1 top spots — best targets for title, prompt detail, and internal link boosts.
                  </p>
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
                    {snapshot.insights.strikingDistanceQueries.slice(0, 12).map((q) => (
                      <div key={q.query} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="font-medium text-neutral-900 dark:text-neutral-200 truncate">
                          {q.query}
                        </span>
                        <div className="flex items-center gap-3 shrink-0 text-[11px] text-neutral-500">
                          <span>{formatNumber(q.impressions)} imp</span>
                          <span>{q.clicks} clk</span>
                          <span className="font-bold text-blue-600">#{q.position}</span>
                        </div>
                      </div>
                    ))}
                    {snapshot.insights.strikingDistanceQueries.length === 0 && (
                      <p className="py-6 text-center text-xs text-neutral-500">
                        No striking-distance queries in this range yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                        Zero-Click High-Impression Queries
                      </h3>
                    </div>
                    <span className="text-[11px] font-bold text-neutral-500">
                      {snapshot.insights.zeroClickHighImpressionQueries.length} found
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    Queries getting 20+ impressions with 0 clicks — ideal for dedicated prompt pages or sharper meta titles.
                  </p>
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
                    {snapshot.insights.zeroClickHighImpressionQueries.slice(0, 12).map((q) => (
                      <div key={q.query} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="font-medium text-neutral-900 dark:text-neutral-200 truncate">
                          {q.query}
                        </span>
                        <div className="flex items-center gap-3 shrink-0 text-[11px] text-neutral-500">
                          <span className="font-bold text-amber-600">{formatNumber(q.impressions)} imp</span>
                          <span>#{q.position}</span>
                        </div>
                      </div>
                    ))}
                    {snapshot.insights.zeroClickHighImpressionQueries.length === 0 && (
                      <p className="py-6 text-center text-xs text-neutral-500">
                        No zero-click high-impression queries found.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'queries' && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={queryFilter}
                    onChange={(e) => setQueryFilter(e.target.value)}
                    placeholder="Filter search queries..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-neutral-500 font-semibold">Sort by:</span>
                  {(['impressions', 'clicks', 'ctr', 'position'] as const).map((field) => (
                    <button
                      key={field}
                      type="button"
                      onClick={() => setQuerySort(field)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold capitalize cursor-pointer ${
                        querySort === field
                          ? 'bg-blue-600 text-white'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {field}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px] tracking-wider">
                      <th className="py-2.5 pr-4">Query</th>
                      <th className="py-2.5 px-3 text-right">Clicks</th>
                      <th className="py-2.5 px-3 text-right">Impressions</th>
                      <th className="py-2.5 px-3 text-right">CTR</th>
                      <th className="py-2.5 pl-3 text-right">Position</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {filteredQueries.slice(0, 150).map((row) => (
                      <tr key={row.query} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                        <td className="py-2.5 pr-4 font-medium text-neutral-900 dark:text-neutral-100">
                          {row.query}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-neutral-900 dark:text-white">
                          {formatNumber(row.clicks)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-neutral-600 dark:text-neutral-300">
                          {formatNumber(row.impressions)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-neutral-600 dark:text-neutral-300">
                          {row.ctr}%
                        </td>
                        <td className="py-2.5 pl-3 text-right font-semibold text-blue-600 dark:text-blue-400">
                          #{row.position}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredQueries.length === 0 && (
                  <p className="py-8 text-center text-xs text-neutral-500">
                    No queries match &ldquo;{queryFilter}&rdquo;.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'pages' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pageFilter}
                      onChange={(e) => setPageFilter(e.target.value)}
                      placeholder="Filter URLs..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPageSource('gsc')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        pageSource === 'gsc'
                          ? 'bg-blue-600 text-white'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      Search Console Pages
                    </button>
                    {snapshot.ga4 && (
                      <button
                        type="button"
                        onClick={() => setPageSource('ga4')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          pageSource === 'ga4'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        GA4 Top Pages
                      </button>
                    )}
                  </div>
                </div>

                {pageSource === 'gsc' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px] tracking-wider">
                          <th className="py-2.5 pr-4">Page URL</th>
                          <th className="py-2.5 px-3 text-right">Clicks</th>
                          <th className="py-2.5 px-3 text-right">Impressions</th>
                          <th className="py-2.5 px-3 text-right">CTR</th>
                          <th className="py-2.5 pl-3 text-right">Position</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {filteredGscPages.slice(0, 150).map((row) => (
                          <tr key={row.page} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                            <td className="py-2.5 pr-4 max-w-md truncate font-mono text-[11px] text-neutral-900 dark:text-neutral-200">
                              <a
                                href={row.page}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 hover:text-blue-600"
                              >
                                <span className="truncate max-w-md">{row.page}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                              </a>
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold">{formatNumber(row.clicks)}</td>
                            <td className="py-2.5 px-3 text-right">{formatNumber(row.impressions)}</td>
                            <td className="py-2.5 px-3 text-right">{row.ctr}%</td>
                            <td className="py-2.5 pl-3 text-right font-semibold text-blue-600">
                              #{row.position}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredGscPages.length === 0 && (
                      <p className="py-8 text-center text-xs text-neutral-500">No pages found.</p>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px] tracking-wider">
                          <th className="py-2.5 pr-4">Page Path &amp; Title</th>
                          <th className="py-2.5 px-3 text-right">Views</th>
                          <th className="py-2.5 px-3 text-right">Users</th>
                          <th className="py-2.5 px-3 text-right">Eng. Rate</th>
                          <th className="py-2.5 pl-3 text-right">Avg Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {filteredGa4Pages.slice(0, 150).map((row, i) => (
                          <tr key={`${row.pagePath}-${i}`} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                            <td className="py-2.5 pr-4 max-w-md">
                              <p className="font-mono text-[11px] font-semibold text-neutral-900 dark:text-white truncate">
                                {row.pagePath}
                              </p>
                              <p className="text-[11px] text-neutral-500 truncate">{row.pageTitle}</p>
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold">{formatNumber(row.screenPageViews)}</td>
                            <td className="py-2.5 px-3 text-right">{formatNumber(row.activeUsers)}</td>
                            <td className="py-2.5 px-3 text-right">{row.engagementRate}%</td>
                            <td className="py-2.5 pl-3 text-right">
                              {formatDuration(row.averageSessionDuration)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Sitemaps Table */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Submitted Sitemaps ({snapshot.gsc.sitemaps.length})
                </h3>
                {snapshot.gsc.sitemaps.length === 0 ? (
                  <p className="text-xs text-neutral-500">No sitemaps reported for this Search Console property.</p>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {snapshot.gsc.sitemaps.map((sm) => (
                      <div key={sm.path} className="py-2.5 flex items-center justify-between gap-3 text-xs flex-wrap">
                        <div className="font-mono text-[11px] font-semibold text-neutral-900 dark:text-neutral-200">
                          {sm.path}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-neutral-500">
                          {sm.lastDownloaded && (
                            <span>Last read: {new Date(sm.lastDownloaded).toLocaleDateString()}</span>
                          )}
                          <span>Errors: {sm.errors || '0'}</span>
                          <span>Warnings: {sm.warnings || '0'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'audience' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* GA4 Traffic Sources */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3 lg:col-span-2">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Traffic Channels &amp; Source / Medium (GA4)
                </h3>
                {!snapshot.ga4 || snapshot.ga4.trafficSources.length === 0 ? (
                  <p className="text-xs text-neutral-500">
                    {snapshot.ga4
                      ? 'No traffic source rows returned for this range.'
                      : 'Select a GA4 property above to view traffic channels.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase text-[10px]">
                          <th className="py-2 pr-4">Channel Group</th>
                          <th className="py-2 px-3">Source / Medium</th>
                          <th className="py-2 px-3 text-right">Sessions</th>
                          <th className="py-2 px-3 text-right">Users</th>
                          <th className="py-2 pl-3 text-right">Eng. Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {snapshot.ga4.trafficSources.slice(0, 25).map((src, idx) => (
                          <tr key={`${src.channelGroup}-${src.sourceMedium}-${idx}`}>
                            <td className="py-2 pr-4 font-bold text-neutral-900 dark:text-white">
                              {src.channelGroup}
                            </td>
                            <td className="py-2 px-3 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                              {src.sourceMedium}
                            </td>
                            <td className="py-2 px-3 text-right font-bold">{formatNumber(src.sessions)}</td>
                            <td className="py-2 px-3 text-right">{formatNumber(src.activeUsers)}</td>
                            <td className="py-2 pl-3 text-right">{src.engagementRate}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Countries */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Top Countries (Search Console)
                  </h3>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
                  {snapshot.gsc.countries.slice(0, 20).map((c) => (
                    <div key={c.key} className="py-2 flex items-center justify-between text-xs">
                      <span className="font-bold uppercase text-neutral-800 dark:text-neutral-200">
                        {c.key}
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-neutral-500">
                        <span className="font-bold text-neutral-900 dark:text-white">
                          {formatNumber(c.clicks)} clk
                        </span>
                        <span>{formatNumber(c.impressions)} imp</span>
                        <span>{c.ctr}%</span>
                      </div>
                    </div>
                  ))}
                  {snapshot.gsc.countries.length === 0 && (
                    <p className="py-6 text-center text-xs text-neutral-500">No country data available.</p>
                  )}
                </div>
              </div>

              {/* Devices */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <MonitorSmartphone className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Devices (Search Console)
                  </h3>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {snapshot.gsc.devices.map((d) => (
                    <div key={d.key} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="font-bold uppercase text-neutral-800 dark:text-neutral-200">
                        {d.key}
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-neutral-500">
                        <span className="font-bold text-neutral-900 dark:text-white">
                          {formatNumber(d.clicks)} clk
                        </span>
                        <span>{formatNumber(d.impressions)} imp</span>
                        <span>{d.ctr}%</span>
                        <span>#{d.position}</span>
                      </div>
                    </div>
                  ))}
                  {snapshot.gsc.devices.length === 0 && (
                    <p className="py-6 text-center text-xs text-neutral-500">No device data available.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Confirmation Modal for Pushing Snapshot to GitHub */}
      {isConfirmPushOpen && snapshot && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600">
                  <FileCode2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-neutral-900 dark:text-white">
                    Push Live SEO Snapshot to GitHub?
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    This will update <code className="font-mono">data/seo-analytics-snapshot.json</code>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsConfirmPushOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-neutral-500">Repository:</span>
                <span className="font-mono font-bold text-neutral-900 dark:text-white">
                  {githubStatus?.owner}/{githubStatus?.repo} ({githubStatus?.branch})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Property:</span>
                <span className="font-semibold text-neutral-900 dark:text-white truncate max-w-[200px]">
                  {snapshot.siteUrl}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Range:</span>
                <span className="font-semibold text-neutral-900 dark:text-white">
                  {snapshot.dateRange.startDate} → {snapshot.dateRange.endDate}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Payload:</span>
                <span className="font-semibold text-neutral-900 dark:text-white">
                  {snapshot.gsc.topQueries.length} queries, {snapshot.gsc.topPages.length} pages
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-neutral-500">
                Optional Commit Message
              </label>
              <input
                type="text"
                value={customCommitMsg}
                onChange={(e) => setCustomCommitMsg(e.target.value)}
                placeholder={`Update data/seo-analytics-snapshot.json (${snapshot.dateRange.endDate})`}
                className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-700 text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsConfirmPushOpen(false)}
                disabled={isPushingGitHub}
                className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPushToGitHub}
                disabled={isPushingGitHub}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                id="seo-confirm-push-github-btn"
              >
                {isPushingGitHub ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                )}
                <span>{isPushingGitHub ? 'Pushing...' : 'Confirm & Push'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
