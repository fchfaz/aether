import React, { useState } from 'react';
import { SlidersHorizontal, User } from 'lucide-react';
import type { AppView } from '../types/music';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'search', label: 'Search' },
  { id: 'library', label: 'Library' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onSelectView,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="relative z-30 bg-[#090A0D]/20 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:grid md:grid-cols-3 md:px-6 lg:px-8">
        {/* Zone 1: Top-left Aether text only */}
        <div className="flex items-center shrink-0 md:justify-self-start">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              onSelectView('home');
            }}
            className="inline-flex min-h-[48px] md:min-h-[44px] items-center text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#38BDF8]"
          >
            <span className="font-display text-lg font-semibold tracking-tight">
              Aether
            </span>
          </a>
        </div>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center justify-center gap-7 md:justify-self-center"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[44px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${
                  isActive
                    ? 'text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#38BDF8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Top-right Personal Icon */}
        <div className="flex items-center shrink-0 md:justify-self-end">
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              aria-label="Open personal audio profile"
              aria-expanded={profileOpen}
              className="inline-flex min-h-[48px] min-w-[48px] md:min-h-[40px] md:min-w-[40px] items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06]">
                <User className="h-4 w-4 text-slate-200" aria-hidden="true" />
              </span>
            </button>

            {profileOpen && (
              <div
                role="dialog"
                aria-label="Personal Profile"
                className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-white/12 bg-[#11141C]/95 p-3 shadow-2xl backdrop-blur-xl"
              >
                <div className="border-b border-white/[0.08] px-2 pb-2.5">
                  <p className="font-display text-sm font-semibold text-slate-100">
                    Personal Listener
                  </p>
                </div>

                <div className="mt-2 flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSelectView('equalizer');
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/[0.07]"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                    <span>Acoustic Equalizer</span>
                  </button>

                  <PWAInstallButton fallback={null} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
