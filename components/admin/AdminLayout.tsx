'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { PostsManager } from './PostsManager';
import { PostEditor } from './PostEditor';
import { CategoriesManager } from './CategoriesManager';
import { SearchHistoryManager } from './SearchHistoryManager';
import { UsersManager } from './UsersManager';
import { PushNotificationsManager } from './PushNotificationsManager';
import { SeoAnalyticsManager } from './SeoAnalyticsManager';
import { PromptPacksManager } from './PromptPacksManager';
import { isPackPost } from '@/lib/pack-security';
import { X } from 'lucide-react';

export const AdminLayout = () => {
  const { adminSubView, editingPostId, posts, isAuthenticated, setShowLoginModal, settings } = useApp();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-neutral-900 flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-md bg-neutral-950 p-8 rounded-3xl border border-neutral-800 text-white">
          <h2 className="text-xl font-bold">Authentication Required</h2>
          <p className="text-xs text-neutral-400">
            You must log in to access the Editorial CMS.
          </p>
          <button
            onClick={() => setShowLoginModal(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 font-bold text-xs shadow-lg shadow-blue-600/30"
          >
            Open Login Dialog
          </button>
        </div>
      </div>
    );
  }

  const renderCurrentSubView = () => {
    switch (adminSubView) {
      case 'posts':
        return <PostsManager key="image" mediaType="image" />;
      case 'video-posts':
        return <PostsManager key="video" mediaType="video" />;
      case 'new-post':
      case 'edit-post': {
        const target = editingPostId ? posts.find((p) => p.id === editingPostId) : undefined;
        if (target && isPackPost(target)) {
          return <PromptPacksManager key={`pack-${target.id}`} initialPackId={target.id} />;
        }
        return <PostEditor key={`image-${editingPostId || 'new-post'}`} mediaType="image" />;
      }
      case 'new-video-post':
      case 'edit-video-post': {
        const target = editingPostId ? posts.find((p) => p.id === editingPostId) : undefined;
        if (target && isPackPost(target)) {
          return <PromptPacksManager key={`pack-${target.id}`} initialPackId={target.id} />;
        }
        return <PostEditor key={`video-${editingPostId || 'new-video-post'}`} mediaType="video" />;
      }
      case 'packs':
        return <PromptPacksManager key={editingPostId ? `pack-${editingPostId}` : 'packs-list'} initialPackId={editingPostId} />;
      case 'categories':
        return <CategoriesManager key={settings.popularTags?.join(',') || 'categories'} />;
      case 'notifications':
        return <PushNotificationsManager />;
      case 'search-history':
        return <SearchHistoryManager />;
      case 'users':
        return <UsersManager />;
      case 'seo-analytics':
        return <SeoAnalyticsManager />;
      default:
        return <PostsManager key="image" mediaType="image" />;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 flex flex-row">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <AdminSidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-black/60 flex">
          <div className="relative w-64">
            <AdminSidebar />
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-white bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div
            className="flex-1"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        <AdminHeader onToggleSidebar={() => setIsMobileSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          {renderCurrentSubView()}
        </main>
      </div>
    </div>
  );
};
