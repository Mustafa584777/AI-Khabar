'use client';

import React from 'react';
import Link from 'next/link';
import { Camera, Wand2, Edit3, Eraser } from 'lucide-react';
import { startRouteNavigation } from '@/lib/navigation';

interface ToolCardItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  studioTab?: 'reverse' | 'generator';
  loadingLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  iconWrapClass: string;
}

const AVAILABLE_TOOLS: ToolCardItem[] = [
  {
    id: 'tool-image-to-prompt',
    title: 'Image to Prompt',
    subtitle: 'Photo to prompt',
    href: '/create',
    studioTab: 'reverse',
    loadingLabel: 'Opening Image-to-Prompt Studio...',
    icon: Camera,
    iconWrapClass: 'bg-red-50 dark:bg-red-950/60 text-[#E60023]',
  },
  {
    id: 'tool-idea-to-prompt',
    title: 'Idea to Prompt',
    subtitle: 'Concept to prompt',
    href: '/create',
    studioTab: 'generator',
    loadingLabel: 'Opening Prompt Generator...',
    icon: Wand2,
    iconWrapClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
  },
  {
    id: 'tool-prompt-editor',
    title: 'Prompt Editor',
    subtitle: 'Refine & customize',
    href: '/prompt-editor',
    loadingLabel: 'Opening AI Prompt Editor...',
    icon: Edit3,
    iconWrapClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'tool-watermark-remover',
    title: 'Watermark Remover',
    subtitle: 'Remove logo in HD',
    href: '/free-gemini-watermark-remover-online',
    loadingLabel: 'Opening Gemini Watermark Remover...',
    icon: Eraser,
    iconWrapClass: 'bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400',
  },
];

export const HomeToolsShowcase = () => {
  const handleToolClick = (tool: ToolCardItem) => {
    if (typeof window !== 'undefined' && tool.studioTab) {
      try {
        sessionStorage.setItem('promptcms_studio_tab', tool.studioTab);
      } catch {}
    }
    startRouteNavigation(tool.href, tool.loadingLabel);
  };

  return (
    <div
      className="w-full max-w-4xl mx-auto my-5 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3"
      aria-label="Available AI prompt tools"
    >
      {AVAILABLE_TOOLS.map((tool) => {
        const Icon = tool.icon;
        return (
          <Link
            key={tool.id}
            id={tool.id}
            href={tool.href}
            onClick={() => handleToolClick(tool)}
            className="group flex items-center gap-3 p-3 sm:p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800/80 shadow-xs hover:shadow-md hover:border-[#E60023]/40 dark:hover:border-[#E60023]/50 transition-all duration-200 text-left cursor-pointer"
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${tool.iconWrapClass}`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate group-hover:text-[#E60023] dark:group-hover:text-red-400 transition-colors">
                {tool.title}
              </div>
              <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                {tool.subtitle}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
};
