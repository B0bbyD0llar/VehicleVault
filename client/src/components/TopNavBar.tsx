import React, { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  Fuel,
  Wrench,
  LineChart,
  Route,
  Disc,
  Landmark,
  FolderLock,
  Ticket,
  Settings as SettingsIcon,
  ChevronDown,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.js';
import { useAuth } from '../context/AuthContext.js';
import { useModules, EnabledModules } from '../context/ModuleContext.js';

interface NavItem {
  label: string;
  path: string;
  icon: React.FC<{ className?: string }>;
  moduleKey?: keyof EnabledModules;
}

export const TopNavBar: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { isModuleEnabled } = useModules();
  const isDriver = user?.role === 'driver';
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const primaryItems: NavItem[] = isDriver
    ? [
        { label: t('dashboard'), path: '/', icon: LayoutDashboard },
        { label: t('fuel'), path: '/fuel', icon: Fuel, moduleKey: 'fuel' },
        { label: t('trips') || 'Ritregistratie', path: '/trips', icon: Route, moduleKey: 'trips' },
      ]
    : [
        { label: t('dashboard'), path: '/', icon: LayoutDashboard },
        { label: t('myGarage'), path: '/vehicles', icon: Car },
        { label: t('fuel'), path: '/fuel', icon: Fuel, moduleKey: 'fuel' },
        { label: t('maintenance'), path: '/maintenance', icon: Wrench, moduleKey: 'maintenance' },
        { label: t('analytics'), path: '/analytics', icon: LineChart, moduleKey: 'analytics' },
      ];

  const secondaryItems: NavItem[] = isDriver
    ? []
    : [
        { label: t('trips') || 'Ritregistratie', path: '/trips', icon: Route, moduleKey: 'trips' },
        { label: t('tires') || 'Bandenbeheer', path: '/tires', icon: Disc, moduleKey: 'tires' },
        { label: t('fixedExpenses') || 'Vaste Lasten', path: '/fixed-expenses', icon: Landmark, moduleKey: 'fixedExpenses' },
        { label: t('documents'), path: '/documents', icon: FolderLock, moduleKey: 'documents' },
        { label: t('vignettes') || 'Tol & Milieu', path: '/vignettes', icon: Ticket, moduleKey: 'vignettes' },
        { label: t('settings'), path: '/settings', icon: SettingsIcon },
      ];

  const visiblePrimary = primaryItems.filter((item) => !item.moduleKey || isModuleEnabled(item.moduleKey));
  const visibleSecondary = secondaryItems.filter((item) => !item.moduleKey || isModuleEnabled(item.moduleKey));

  return (
    <nav className="hidden md:block border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-4 md:px-6 shrink-0">
      <div className="max-w-7xl mx-auto h-11 flex items-center justify-between gap-2">
        <div className="flex items-center space-x-1 overflow-x-auto scrollbar-none">
          {visiblePrimary.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                    isActive
                      ? 'bg-accent-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        {visibleSecondary.length > 0 && (
          <div className="relative shrink-0" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
            >
              <span>{t('navMore')}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 p-1.5 space-y-0.5">
                {visibleSecondary.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                          isActive
                            ? 'bg-accent-50 dark:bg-accent-950/40 text-accent-700 dark:text-accent-300'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`
                      }
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};
