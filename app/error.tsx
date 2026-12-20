'use client';

import { useEffect } from 'react';
import { Home, RefreshCw } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App runtime error:', error);
    try {
      const msg = String(error?.message || error?.name || '').toLowerCase();
      const isStaleRouterOrChunkError =
        msg.includes('chunkloaderror') ||
        msg.includes('loading chunk') ||
        msg.includes('failed to fetch dynamically imported module') ||
        msg.includes('unexpected token') ||
        msg.includes('cannot read properties of undefined') ||
        msg.includes('minified react error');

      const retryKey = 'zeena_error_auto_recovered_at';
      const lastRetry = Number(sessionStorage.getItem(retryKey) || 0);
      if (isStaleRouterOrChunkError && Date.now() - lastRetry > 15000) {
        sessionStorage.setItem(retryKey, String(Date.now()));
        const cacheStorage = typeof window !== 'undefined' ? window.caches : undefined;
        if (cacheStorage) {
          void cacheStorage
            .keys()
            .then((keys) => Promise.all(keys.map((k) => cacheStorage.delete(k))))
            .finally(() => window.location.reload());
          return;
        }
        window.location.reload();
      }
    } catch {}
  }, [error]);

  const handleHardRetry = () => {
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'PURGE_ALL_CACHES' });
      }
      const cacheStorage = typeof window !== 'undefined' ? window.caches : undefined;
      if (cacheStorage) {
        void cacheStorage
          .keys()
          .then((keys) => Promise.all(keys.map((k) => cacheStorage.delete(k))))
          .finally(() => window.location.reload());
        return;
      }
      reset();
    } catch (e) {
      console.error(e);
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Something went wrong
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          An unexpected error occurred. You can try refreshing or returning to the homepage.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 pt-2 w-full max-w-xs mx-auto">
          <button
            type="button"
            onClick={handleHardRetry}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#E60023] hover:bg-[#ad001a] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <a
            href="/"
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white font-bold text-sm transition-all"
          >
            <Home className="w-4 h-4" />
            <span>Go to Homepage</span>
          </a>
        </div>
      </div>
    </div>
  );
}
