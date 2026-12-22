'use client';

import React from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  Bookmark,
  User,
  Sparkles,
  Search,
  Crown,
  Bell,
  Home,
} from 'lucide-react';
import { NotificationService } from '@/lib/notifications';
import Link from 'next/link';
import { PWAInstallButton } from './PWAInstallButton';
import { PromoMarqueeBar } from './PromoMarqueeBar';
import { getEmailAvatarUrl } from '@/lib/utils';

export const Header = () => {
  const pathname = usePathname();
  const router = useRouter();
  const {
    bookmarkedIds,
    setIsBookmarksDrawerOpen,
    setSelectedCategory,
    setSelectedSort,
    searchQuery,
    setSearchQuery,
    setIsSearchModalOpen,
    setIsNotificationsModalOpen,
    setIsUserAuthModalOpen,
    setSelectedPost,
    isProUser,
    planTier,
    userAccount,
    openAuthModal,
  } = useApp();

  const [unreadNotifs, setUnreadNotifs] = React.useState(0);

  React.useEffect(() => {
    const update = () => {
      const list = NotificationService.getNotifications();
      setUnreadNotifs(list.filter((n) => !n.read).length);
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);

  const isHomeActive = pathname === '/';
  const isCreateActive = pathname === '/create';

  const closeAllOverlays = () => {
    setSelectedPost(null);
    setIsBookmarksDrawerOpen(false);
    setIsSearchModalOpen(false);
    setIsNotificationsModalOpen(false);
    setIsUserAuthModalOpen(false);
  };

  const handleNav = (
    e: React.MouseEvent,
    _targetView: 'public' | 'studio-tool' | 'notifications' | 'user-dashboard',
    targetPath: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.button === 1) return;
    e.preventDefault();
    closeAllOverlays();

    const currentBrowserPath =
      typeof window !== 'undefined' ? window.location.pathname : pathname;

    if (pathname === targetPath && currentBrowserPath === targetPath) {
      if (targetPath === '/') {
        setSelectedCategory('');
        setSelectedSort('random');
        setSearchQuery('');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (typeof window !== 'undefined') {
      const startPath = window.location.pathname;
      const isShallow = Boolean(
        window.history.state &&
          typeof window.history.state === 'object' &&
          (window.history.state as Record<string, unknown>).isShallowModal
      );

      // Avoid Next.js App Router stalling when navigating out of a shallow pushState modal URL
      if (isShallow && targetPath !== '/') {
        window.location.assign(targetPath);
        return;
      }

      router.push(targetPath);

      // Failsafe: if client navigation fails silently or stalls, force full navigation so the page always opens
      window.setTimeout(() => {
        if (window.location.pathname === startPath && window.location.pathname !== targetPath) {
          window.location.assign(targetPath);
        }
      }, 1600);
      return;
    }

    router.push(targetPath);
  };

  const handleBookmarksClick = () => {
    setIsSearchModalOpen(false);
    setIsNotificationsModalOpen(false);
    setIsBookmarksDrawerOpen(true);
  };

  const handleOpenSearch = () => {
    setIsBookmarksDrawerOpen(false);
    setIsNotificationsModalOpen(false);
    setIsSearchModalOpen(true);
  };

  const warmRoute = (path: string) => {
    try {
      router.prefetch(path);
    } catch {}
  };

  return (
    <>
    <header className="sticky top-0 z-40 w-full bg-white/98 dark:bg-neutral-950/98 border-b border-neutral-200/80 dark:border-neutral-800/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-4">
        {/* Left: Brand Icon & Navigation Pills */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <a
            href="/"
            onMouseEnter={() => warmRoute('/')}
            onClick={(e) => handleNav(e, 'public', '/')}
            className="flex items-center group focus:outline-none p-1 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            id="brand-logo-btn"
            title="Trending Copy Paste Photo Prompts"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden group-hover:scale-105 transition-transform shrink-0 relative flex items-center justify-center bg-transparent border-0 shadow-none">
              <Image
                src="/logo.png"
                alt="Zeena Prompt"
                width={40}
                height={40}
                unoptimized
                className="w-full h-full object-cover rounded-full bg-transparent border-0 shadow-none"
                priority
              />
            </div>
          </a>

          {/* Desktop Navigation Tabs */}
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <a
              href="/"
              onMouseEnter={() => warmRoute('/')}
              onClick={(e) => handleNav(e, 'public', '/')}
              className={`px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                isHomeActive
                  ? 'bg-red-50 text-[#E60023] dark:bg-red-950/40 dark:text-red-400 border border-red-200/90 dark:border-red-900/50 shadow-xs'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-[#efefef] dark:hover:bg-neutral-800'
              }`}
            >
              <Home className={`w-4 h-4 ${isHomeActive ? 'text-[#E60023] fill-[#E60023]' : 'text-neutral-500 dark:text-neutral-400'}`} />
              <span>Home</span>
            </a>

            {/* Create / AI Studio Route Link */}
            <a
              href="/create"
              onMouseEnter={() => warmRoute('/create')}
              onClick={(e) => handleNav(e, 'studio-tool', '/create')}
              className={`px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                isCreateActive
                  ? 'bg-[#E60023] text-white shadow-sm'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-[#E60023]'
              }`}
              id="header-create-tool-btn"
              title="Create - Image to Prompt & Text to Image"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Create</span>
            </a>

            {/* Prompt Editor Route Link */}
            <Link
              href="/prompt-editor"
              onMouseEnter={() => warmRoute('/prompt-editor')}
              onClick={closeAllOverlays}
              className={`hidden lg:flex px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 items-center gap-1.5 cursor-pointer active:scale-95 ${
                pathname === '/prompt-editor'
                  ? 'bg-[#E60023] text-white shadow-sm'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              id="header-prompt-editor-btn"
              title="AI Prompt Editor & Refiner"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Prompt Editor</span>
            </Link>
          </nav>
        </div>

        {/* Center: Search Trigger Bar (Desktop & Mobile) */}
        <div className="flex-1 max-w-md hidden md:flex items-center">
          <button
            type="button"
            onMouseEnter={() => { void import('./SearchExploreModal'); }}
            onTouchStart={() => { void import('./SearchExploreModal'); }}
            onClick={handleOpenSearch}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#f0f0f0] dark:bg-neutral-800 hover:bg-[#e4e4e4] dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-400 text-xs font-medium transition-all group cursor-pointer active:scale-[0.99]"
            id="header-search-trigger-btn"
            title="Search prompts, categories, and tags"
          >
            <Search className="w-4 h-4 text-neutral-400 group-hover:text-[#E60023] transition-colors" />
            <span className="truncate">
              {searchQuery ? `Searching: "${searchQuery}"` : 'Search for ideas, prompts, subjects...'}
            </span>
          </button>
        </div>

        {/* Right: Saved, Account & Admin Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Notifications Button */}
          <Link
            href="/notifications"
            prefetch={false}
            onMouseEnter={() => warmRoute('/notifications')}
            onClick={closeAllOverlays}
            className={`hidden sm:flex relative items-center justify-center p-2 rounded-full transition-colors cursor-pointer active:scale-95 ${
              pathname === '/notifications'
                ? 'bg-[#E60023] text-white shadow-xs'
                : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
            title="Notifications & Updates"
            id="header-notifications-btn"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifs > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E60023] text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white dark:ring-neutral-950">
                {unreadNotifs > 9 ? '9+' : unreadNotifs}
              </span>
            )}
          </Link>

          {/* Saved Prompts */}
          <button
            type="button"
            onMouseEnter={() => { void import('./BookmarksDrawer'); }}
            onTouchStart={() => { void import('./BookmarksDrawer'); }}
            onClick={handleBookmarksClick}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#E60023] hover:bg-[#ad081b] text-white text-xs sm:text-sm font-bold shadow-sm transition-all transform active:scale-95 cursor-pointer"
            title="View Saved Prompts"
            id="header-bookmarks-btn"
          >
            <Bookmark className="w-4 h-4 fill-current" />
            <span className="hidden sm:inline">Saved</span>
            {bookmarkedIds.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white text-[#E60023] text-[11px] font-black">
                {bookmarkedIds.length}
              </span>
            )}
          </button>

          {/* PWA Install Button */}
          <PWAInstallButton />

          {/* Razorpay Pro Upgrade Button -> Navigates to /pricing */}
          <Link
            href="/pricing"
            prefetch={false}
            onMouseEnter={() => warmRoute('/pricing')}
            onClick={closeAllOverlays}
            className={`px-3 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
              isProUser
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                : 'bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 shadow-xs'
            }`}
            title="Upgrade to Pro - View Pricing Plans"
            id="header-pro-upgrade-btn"
          >
            <Crown className={`w-3.5 h-3.5 ${isProUser ? 'text-amber-500 fill-amber-500' : 'text-amber-400'}`} />
            <span>{isProUser ? (planTier ? planTier.toUpperCase() : 'PRO') : 'PRO'}</span>
          </Link>

          {/* User Profile / Dashboard Button (Hidden on mobile devices) */}
          {userAccount?.isLoggedIn ? (
            <Link
              href="/dashboard"
              prefetch={false}
              onMouseEnter={() => warmRoute('/dashboard')}
              onClick={closeAllOverlays}
              className={`hidden sm:flex px-3.5 py-2 rounded-full text-xs font-bold transition-colors items-center gap-1.5 cursor-pointer active:scale-95 ${
                pathname === '/dashboard'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'bg-[#efefef] dark:bg-neutral-800 hover:bg-[#e2e2e2] dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
              }`}
              title="My Creative Dashboard"
              id="header-user-dashboard-btn"
            >
              <img
                src={
                  userAccount.avatar && !userAccount.avatar.includes('unsplash.com')
                    ? userAccount.avatar
                    : getEmailAvatarUrl(userAccount.email, userAccount.name)
                }
                alt={userAccount.name || 'User Profile'}
                className="w-4 h-4 rounded-full object-cover border border-emerald-500/50"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const fallbackSeed = userAccount.name || userAccount.email?.split('@')[0] || 'User';
                  (e.currentTarget as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackSeed)}&background=0284c7&color=ffffff&size=128&bold=true&length=2`;
                }}
              />
              <span className="hidden md:inline">
                {userAccount.name ? userAccount.name.split(' ')[0] : 'Dashboard'}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onMouseEnter={() => { void import('./UserAuthModal'); }}
              onTouchStart={() => { void import('./UserAuthModal'); }}
              onClick={() => openAuthModal('Sign in to access your creative dashboard, credits, and saved prompts.')}
              className="hidden sm:flex px-4 py-2 rounded-full text-xs font-bold bg-[#efefef] dark:bg-neutral-800 hover:bg-[#e2e2e2] dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition-colors items-center gap-1.5 cursor-pointer active:scale-95"
              title="Sign In / Register"
              id="header-user-signin-btn"
            >
              <User className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
    <PromoMarqueeBar />
    </>
  );
};

