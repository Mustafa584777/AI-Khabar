'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/public/Header';
import { HeroSection } from '@/components/public/HeroSection';
import { ToolFilterBar } from '@/components/public/ToolFilterBar';
import { PromptGrid } from '@/components/public/PromptGrid';
import { Footer } from '@/components/public/Footer';
import { SEOContentSection } from '@/components/public/SEOContentSection';
import { BottomNav } from '@/components/public/BottomNav';
import { PromptPost, Category, SiteSettings } from '@/types/prompt';
import { prepareViewportPromptCards } from '@/lib/viewport-cache';

const AdminLayout = dynamic(() => import('@/components/admin/AdminLayout').then((m) => m.AdminLayout), { ssr: false });

function MainApp() {
  const { currentView } = useApp();

  if (currentView === 'admin') {
    return <AdminLayout />;
  }

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans transition-colors flex flex-col pb-20 sm:pb-8">
      <Header />

      {/* Public Home Feed */}
      <main id="view-public-home" className="flex-1">
        <HeroSection />
        <ToolFilterBar />
        <PromptGrid />
        <SEOContentSection />
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}

interface HomeClientWrapperProps {
  initialPosts?: PromptPost[];
  initialCategories?: Category[];
  initialSettings?: SiteSettings;
}

export function HomeClientWrapper({ initialPosts }: HomeClientWrapperProps) {
  const { setPosts } = useApp();

  React.useEffect(() => {
    if (initialPosts && initialPosts.length > 0) {
      setPosts((prev) => {
        if (!prev || prev.length === 0) return initialPosts;
        const byId = new Map<string, PromptPost>();
        for (const p of prev) {
          if (p?.id) byId.set(p.id, p);
        }
        const newTop: PromptPost[] = [];
        for (const p of initialPosts) {
          if (!p?.id) continue;
          const existing = byId.get(p.id);
          if (!existing) {
            newTop.push(p);
          } else {
            const pTime = new Date(p.updatedAt || p.publishedAt || p.createdAt || 0).getTime() || 0;
            const eTime = new Date(existing.updatedAt || existing.publishedAt || existing.createdAt || 0).getTime() || 0;
            if (pTime >= eTime) {
              byId.set(p.id, { ...existing, ...p });
            }
          }
        }
        if (newTop.length === 0) {
          return Array.from(byId.values());
        }
        return [...newTop, ...Array.from(byId.values())];
      });
      prepareViewportPromptCards(initialPosts, 10);
    }
  }, [initialPosts, setPosts]);

  return <MainApp />;
}
