import React, { useState } from 'react';
import { LayoutGrid, CheckCircle2, PanelLeft, PanelTop } from 'lucide-react';
import { useTheme, UiDesign, NavLayout } from '../../context/ThemeContext.js';
import { useLanguage } from '../../context/LanguageContext.js';
import { useAuth } from '../../context/AuthContext.js';
import { apiFetch } from '../../api/client.js';

export const UiDesignSelectorCard: React.FC = () => {
  const { uiDesign, setUiDesign, navLayout, setNavLayout } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  if (user?.role !== 'admin') return null;

  const handleSelect = async (design: UiDesign) => {
    if (design === uiDesign || saving) return;
    const prev = uiDesign;
    setUiDesign(design);
    setSaving(true);
    try {
      await apiFetch('/api/settings/ui-design', {
        method: 'PUT',
        body: JSON.stringify({ uiDesign: design }),
      });
    } catch (err: any) {
      setUiDesign(prev);
      alert(err?.message || t('uiDesignSaveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleSelectNav = async (layout: NavLayout) => {
    if (layout === navLayout || saving) return;
    const prev = navLayout;
    setNavLayout(layout);
    setSaving(true);
    try {
      await apiFetch('/api/settings/ui-design', {
        method: 'PUT',
        body: JSON.stringify({ navLayout: layout }),
      });
    } catch (err: any) {
      setNavLayout(prev);
      alert(err?.message || t('uiDesignSaveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800/80">
      <div>
        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
          <LayoutGrid className="w-3.5 h-3.5 text-sky-500" />
          <span>{t('uiDesignTitle')}</span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          {t('uiDesignHint')}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {/* Option 1: Classic Cards */}
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSelect('classic')}
          className={`text-left rounded-xl border p-3 transition flex flex-col space-y-2.5 ${
            uiDesign === 'classic'
              ? 'border-accent-500 bg-white dark:bg-slate-900 ring-2 ring-accent-500/20'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          {/* Mini Preview SVG: Classic Rounded Cards */}
          <svg viewBox="0 0 220 96" className="w-full h-24 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
            <rect x="0" y="0" width="42" height="96" fill="#0f172a" />
            <circle cx="12" cy="14" r="4" fill="#38bdf8" />
            <rect x="20" y="12" width="16" height="4" rx="2" fill="#e2e8f0" />
            <rect x="6" y="26" width="30" height="6" rx="3" fill="#1e293b" />
            <rect x="6" y="36" width="30" height="6" rx="3" fill="#1e293b" />
            <rect x="50" y="8" width="76" height="32" rx="8" fill="#ffffff" stroke="#cbd5e1" />
            <rect x="110" y="13" width="10" height="10" rx="3" fill="#e0f2fe" />
            <rect x="56" y="14" width="32" height="4" rx="2" fill="#94a3b8" />
            <rect x="56" y="23" width="40" height="7" rx="2" fill="#0f172a" />
            <rect x="134" y="8" width="76" height="32" rx="8" fill="#ffffff" stroke="#cbd5e1" />
            <rect x="194" y="13" width="10" height="10" rx="3" fill="#d1fae5" />
            <rect x="140" y="14" width="32" height="4" rx="2" fill="#94a3b8" />
            <rect x="140" y="23" width="40" height="7" rx="2" fill="#0f172a" />
            <rect x="50" y="48" width="160" height="40" rx="8" fill="#ffffff" stroke="#cbd5e1" />
            <rect x="58" y="56" width="54" height="5" rx="2" fill="#0f172a" />
            <rect x="58" y="67" width="144" height="6" rx="3" fill="#e2e8f0" />
            <rect x="58" y="67" width="96" height="6" rx="3" fill="#0284c7" />
          </svg>

          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {t('uiDesignClassicTitle')}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                {t('uiDesignClassicDesc')}
              </div>
            </div>
            {uiDesign === 'classic' && (
              <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-accent-600 dark:text-accent-400 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('uiDesignActiveBadge')}</span>
              </span>
            )}
          </div>
        </button>

        {/* Option 2: Precision Cockpit */}
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSelect('precision')}
          className={`text-left rounded-xl border p-3 transition flex flex-col space-y-2.5 ${
            uiDesign === 'precision'
              ? 'border-accent-500 bg-white dark:bg-slate-900 ring-2 ring-accent-500/20'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          {/* Mini Preview SVG: Precision Cockpit Hairlines */}
          <svg viewBox="0 0 220 96" className="w-full h-24 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950">
            <rect x="0" y="0" width="42" height="96" fill="#090d16" />
            <line x1="42" y1="0" x2="42" y2="96" stroke="#1e293b" strokeWidth="1" />
            <rect x="8" y="10" width="24" height="4" rx="1" fill="#f8fafc" />
            <rect x="8" y="24" width="26" height="4" rx="1" fill="#334155" />
            <rect x="8" y="34" width="22" height="4" rx="1" fill="#1e293b" />
            <rect x="50" y="8" width="160" height="28" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
            <line x1="103" y1="8" x2="103" y2="36" stroke="#1e293b" strokeWidth="1" />
            <line x1="156" y1="8" x2="156" y2="36" stroke="#1e293b" strokeWidth="1" />
            <rect x="56" y="14" width="28" height="3" fill="#64748b" />
            <rect x="56" y="21" width="36" height="6" fill="#f8fafc" />
            <rect x="109" y="14" width="28" height="3" fill="#64748b" />
            <rect x="109" y="21" width="34" height="6" fill="#f8fafc" />
            <rect x="162" y="14" width="28" height="3" fill="#64748b" />
            <rect x="162" y="21" width="32" height="6" fill="#f59e0b" />
            <rect x="50" y="42" width="160" height="46" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
            <line x1="50" y1="56" x2="210" y2="56" stroke="#1e293b" strokeWidth="1" />
            <line x1="50" y1="71" x2="210" y2="71" stroke="#1e293b" strokeWidth="1" />
            <rect x="58" y="47" width="60" height="4" fill="#e2e8f0" />
            <rect x="58" y="61" width="76" height="4" fill="#94a3b8" />
            <rect x="174" y="61" width="28" height="4" fill="#e2e8f0" />
            <rect x="58" y="76" width="64" height="4" fill="#94a3b8" />
            <rect x="174" y="76" width="28" height="4" fill="#e2e8f0" />
          </svg>

          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {t('uiDesignPrecisionTitle')}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                {t('uiDesignPrecisionDesc')}
              </div>
            </div>
            {uiDesign === 'precision' && (
              <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-accent-600 dark:text-accent-400 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('uiDesignActiveBadge')}</span>
              </span>
            )}
          </div>
        </button>
      </div>

      {/* Navigation Layout Option (Sidebar vs Topbar) */}
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/80 space-y-2">
        <div className="text-xs font-bold text-slate-900 dark:text-white">
          {t('navLayoutTitle')}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSelectNav('sidebar')}
            className={`inline-flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
              navLayout === 'sidebar'
                ? 'bg-white dark:bg-slate-900 border-accent-500 text-accent-600 dark:text-accent-400 ring-2 ring-accent-500/20'
                : 'bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span>{t('navLayoutSidebar')}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSelectNav('topbar')}
            className={`inline-flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
              navLayout === 'topbar'
                ? 'bg-white dark:bg-slate-900 border-accent-500 text-accent-600 dark:text-accent-400 ring-2 ring-accent-500/20'
                : 'bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PanelTop className="w-3.5 h-3.5" />
            <span>{t('navLayoutTopbar')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
