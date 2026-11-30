import React, { useState } from 'react';
import {
  Award,
  Compass,
  Flame,
  Home,
  LogOut,
  Menu,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { AppSection, UserProfile } from '../types/vie';
import { CookieIcon } from './TopicIllustration';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  profile: UserProfile;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}> = [
  { id: 'home', label: 'Home', icon: Home, activeClass: 'bg-sky-500 text-white shadow-[0_3px_0_#0284C7]' },
  { id: 'adventure', label: 'Map Adventure', icon: Compass, activeClass: 'bg-emerald-500 text-white shadow-[0_3px_0_#16A34A]' },
  { id: 'progress', label: 'Progress', icon: Award, activeClass: 'bg-amber-400 text-slate-900 shadow-[0_3px_0_#D97706]' },
  { id: 'boutique', label: 'Boutique', icon: ShoppingBag, activeClass: 'bg-red-500 text-white shadow-[0_3px_0_#DC2626]' },
  { id: 'character', label: 'Character', icon: Shirt, activeClass: 'bg-sky-600 text-white shadow-[0_3px_0_#0369A1]' },
  { id: 'profile', label: 'Profile', icon: UserIcon, activeClass: 'bg-emerald-600 text-white shadow-[0_3px_0_#15803D]' },
  { id: 'settings', label: 'Settings', icon: Settings, activeClass: 'bg-slate-800 text-white shadow-[0_3px_0_#334155]' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  onNavigate,
  profile,
  onSignOut,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (section: AppSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-sky-500 via-blue-500 to-sky-600 shadow-[0_6px_24px_rgba(14,165,233,0.28)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-3">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 shrink-0 text-left group"
        >
          <span className="relative inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-900 font-display font-extrabold text-lg shadow-[0_4px_0_#D97706] group-hover:-translate-y-0.5 transition-transform">
            V
            <Sparkles className="w-3 h-3 text-red-500 absolute -top-1 -right-1 fill-red-500" />
          </span>
          <div className="leading-none">
            <span className="block font-display text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap drop-shadow-sm">
              V.I.E
            </span>
            <span className="hidden sm:block text-[10px] font-extrabold tracking-wider uppercase text-yellow-300 whitespace-nowrap">
              ENGLISH LEARNING FOR KIDS
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1.5 bg-sky-900/25 backdrop-blur-sm p-1.5 rounded-2xl">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all ${
                  active
                    ? item.activeClass
                    : 'text-sky-50 hover:text-slate-900 hover:bg-yellow-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Cookies, Streak & Sign Out */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('boutique')}
            title="Open VIE Boutique"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-900 font-extrabold text-sm shadow-[0_3px_0_#D97706] hover:-translate-y-0.5 transition-transform whitespace-nowrap tabular-nums"
          >
            <CookieIcon className="w-5 h-5" />
            <span>{profile.cookieBalance}</span>
          </button>

          <div
            className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-2xl bg-gradient-to-b from-red-500 to-rose-600 text-white font-extrabold text-sm shadow-[0_3px_0_#991B1B] whitespace-nowrap tabular-nums"
            title="Daily Streak"
          >
            <Flame className="w-4 h-4 fill-yellow-300 text-yellow-300" />
            <span>{profile.streakCount}d</span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-orange-500 hover:bg-red-500 text-white font-extrabold text-xs shadow-[0_3px_0_#C2410C] transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2.5 rounded-2xl bg-yellow-400 text-slate-900 hover:bg-yellow-300 shadow-[0_3px_0_#D97706] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-sky-600 px-4 py-4 shadow-lg space-y-3 border-t border-sky-400/40">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-yellow-300 px-1">
            V.I.E – ENGLISH LEARNING FOR KIDS
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`py-2.5 px-3 rounded-2xl text-sm font-extrabold flex items-center gap-2 transition-all ${
                    active ? item.activeClass : 'bg-sky-500/70 text-white hover:bg-yellow-300 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onSignOut}
              className="py-2.5 px-3 rounded-2xl text-sm font-extrabold bg-red-500 text-white hover:bg-red-600 shadow-[0_3px_0_#991B1B] flex items-center gap-2"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
