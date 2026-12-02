import React, { useState } from 'react';
import { Bell, CalendarCheck, Edit2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { MaintenanceInterval, Vehicle } from '../../types/index.js';
import { useLanguage } from '../../context/LanguageContext.js';
import { formatDisplayDate } from '../../utils/format.js';
import { getInspectionTerm } from '../../utils/inspectionTerms.js';
import { IntervalProgressBar } from '../IntervalProgressBar.js';
import { apiFetch } from '../../api/client.js';

interface SimpleMaintenanceViewProps {
  vehicle: Vehicle;
  intervals: MaintenanceInterval[];
  onAddSchedule: () => void;
  onEditInterval: (interval: MaintenanceInterval) => void;
  onDeleteInterval: (id: string) => Promise<void>;
  onVehicleUpdated: () => void;
}

const DETAILED_PRESET_PARTS = new Set([
  'Banden (Voor)',
  'Banden (Achter)',
  'Bougies',
  'Lucht- / Interieurfilter',
  'Remvloeistof',
  'Versnellingsbakolie',
  'Ketting & Tandwielen (Motor)',
  'Klepspeling (Motor)',
]);

export const SimpleMaintenanceView: React.FC<SimpleMaintenanceViewProps> = ({
  vehicle,
  intervals,
  onAddSchedule,
  onEditInterval,
  onDeleteInterval,
  onVehicleUpdated,
}) => {
  const { t, lang } = useLanguage();
  const [updatingField, setUpdatingField] = useState<string | null>(null);

  const apkEnabled = vehicle.apk_notifications_enabled !== false;
  const maintEnabled = vehicle.maintenance_notifications_enabled !== false;
  const inspTerm = getInspectionTerm(vehicle.plate_country, lang);

  // Show milestones, general inspection, and any user-customized intervals; hide granular DIY parts in Simple mode
  const simpleIntervals = intervals.filter((item) => {
    if (item.intervalType === 'milestone') return true;
    const label = item.customName || item.categoryName;
    return !DETAILED_PRESET_PARTS.has(label);
  });
  const hiddenCount = intervals.length - simpleIntervals.length;

  const toggleReminder = async (
    field: 'apk_notifications_enabled' | 'maintenance_notifications_enabled',
    nextVal: boolean
  ) => {
    setUpdatingField(field);
    try {
      await apiFetch(`/api/vehicles/${vehicle.id}`, {
        method: 'PUT',
        body: JSON.stringify({ [field]: nextVal }),
      });
      onVehicleUpdated();
    } catch (err: any) {
      alert(err?.message || t('intervalSaveFailed'));
    } finally {
      setUpdatingField(null);
    }
  };

  const apkStatusBadge = (() => {
    if (!vehicle.apk_expiration_date || !vehicle.apk_status) return null;
    if (vehicle.apk_status.isOverdue) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/50">
          {inspTerm.badgeOverdue}
        </span>
      );
    }
    if (vehicle.apk_status.isDueSoon) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/50">
          {inspTerm.badgeDueSoon} ({vehicle.apk_status.daysRemaining}d)
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/50">
        {inspTerm.badgeValid}
      </span>
    );
  })();

  return (
    <div className="space-y-5">
      {/* 1. APK & Reminder Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <CalendarCheck className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('simpleApkTitle')}
            </h2>
            {apkStatusBadge}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
            {vehicle.apk_expiration_date
              ? t('simpleApkValidUntil', { date: formatDisplayDate(vehicle.apk_expiration_date) })
              : t('simpleApkNotSet')}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t('simpleApkReminderHint')}
          </p>
        </div>

        <label className="inline-flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={apkEnabled}
            disabled={updatingField === 'apk_notifications_enabled'}
            onChange={(e) => toggleReminder('apk_notifications_enabled', e.target.checked)}
            className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          <Bell className={`w-3.5 h-3.5 ${apkEnabled ? 'text-sky-500' : 'text-slate-400'}`} />
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {t('simpleApkReminderLabel')}
          </span>
        </label>
      </div>

      {/* 2. Garage Maintenance Schedule & Reminders */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>{t('simpleScheduleTitle')}</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('simpleScheduleHint')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={maintEnabled}
                disabled={updatingField === 'maintenance_notifications_enabled'}
                onChange={(e) => toggleReminder('maintenance_notifications_enabled', e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {t('simpleMaintReminderLabel')}
              </span>
            </label>

            <button
              type="button"
              onClick={onAddSchedule}
              className="px-3 py-1.5 bg-accent-600 hover:bg-accent-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('simpleAddScheduleBtn')}</span>
            </button>
          </div>
        </div>

        {simpleIntervals.length === 0 ? (
          <div className="text-xs text-slate-400 text-center py-8">
            {t('simpleNoSchedule')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {simpleIntervals.map((interval) => (
              <div
                key={interval.id}
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-4 rounded-xl flex flex-col justify-between"
              >
                <IntervalProgressBar interval={interval} />
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800/80 font-medium">
                  <span>
                    {interval.intervalType === 'milestone'
                      ? t('milestoneTargetSummary', {
                          km: interval.targetOdometer ? interval.targetOdometer.toLocaleString() : '—',
                          date: interval.targetDate ? formatDisplayDate(interval.targetDate) : '—',
                        })
                      : `${t('everyKm')} ${interval.intervalKm?.toLocaleString() || '—'} km / ${
                          interval.intervalMonths ? `${interval.intervalMonths} ${t('months')}` : '—'
                        }`}
                  </span>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => onEditInterval(interval)}
                      className="text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                      title={t('editPart')}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteInterval(interval.id)}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                      title={t('delete')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {hiddenCount > 0 && (
          <p className="text-[11px] text-slate-400 pt-1">
            {t('simpleHiddenPartsHint', { count: hiddenCount })}
          </p>
        )}
      </div>
    </div>
  );
};
