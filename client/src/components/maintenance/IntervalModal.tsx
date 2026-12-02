import React, { useState, useEffect } from 'react';
import { ShieldCheck, Edit2, X, Flag } from 'lucide-react';
import { MaintenanceInterval, ServiceCategory, Vehicle } from '../../types/index.js';
import { DatePicker } from '../DatePicker.js';
import { useLanguage } from '../../context/LanguageContext.js';
import { apiFetch } from '../../api/client.js';

interface IntervalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  vehicleId: string;
  vehicle?: Vehicle;
  categories: ServiceCategory[];
  editingInterval?: MaintenanceInterval | null;
  defaultOdometer?: number;
}

function getVehicleBaseDate(vehicle?: Vehicle): string | null {
  if (!vehicle) return null;
  if (vehicle.rdw_data) {
    try {
      const parsed = typeof vehicle.rdw_data === 'string' ? JSON.parse(vehicle.rdw_data) : vehicle.rdw_data;
      const rawDate = parsed?.datum_eerste_toelating || parsed?.raw?.datum_eerste_toelating;
      if (rawDate) {
        const s = String(rawDate).trim();
        if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
        if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
      }
    } catch {}
  }
  if (vehicle.year) return `${vehicle.year}-01-01`;
  if (vehicle.purchase_date) return vehicle.purchase_date.slice(0, 10);
  return null;
}

export const IntervalModal: React.FC<IntervalModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  vehicleId,
  vehicle,
  categories,
  editingInterval,
  defaultOdometer,
}) => {
  const { t, translateCategory } = useLanguage();

  const [intervalType, setIntervalType] = useState<'recurring' | 'milestone'>('recurring');
  const [categoryId, setCategoryId] = useState('');
  const [customName, setCustomName] = useState('');
  const [intervalKm, setIntervalKm] = useState('15000');
  const [intervalMonths, setIntervalMonths] = useState('12');
  const [lastServiceDate, setLastServiceDate] = useState('');
  const [lastServiceOdo, setLastServiceOdo] = useState('0');
  const [targetOdometer, setTargetOdometer] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [yearsHelper, setYearsHelper] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingInterval) {
      setIntervalType(editingInterval.intervalType === 'milestone' ? 'milestone' : 'recurring');
      setCategoryId(editingInterval.categoryId || (categories[0]?.id || ''));
      setCustomName(editingInterval.customName || '');
      setIntervalKm(editingInterval.intervalKm ? String(editingInterval.intervalKm) : '');
      setIntervalMonths(editingInterval.intervalMonths ? String(editingInterval.intervalMonths) : '');
      setLastServiceDate(editingInterval.lastServiceDate ? editingInterval.lastServiceDate.split('T')[0] : '');
      setLastServiceOdo(editingInterval.lastServiceOdometer ? String(editingInterval.lastServiceOdometer) : '');
      setTargetOdometer(editingInterval.targetOdometer ? String(editingInterval.targetOdometer) : '');
      setTargetDate(editingInterval.targetDate ? editingInterval.targetDate.split('T')[0] : '');
      setIsCompleted(Boolean(editingInterval.isCompleted));
      setYearsHelper('');
    } else {
      setIntervalType('recurring');
      setCategoryId(categories[0]?.id || '');
      setCustomName('');
      setIntervalKm('15000');
      setIntervalMonths('12');
      setLastServiceDate('');
      setLastServiceOdo(defaultOdometer ? String(defaultOdometer) : '');
      setTargetOdometer('');
      setTargetDate('');
      setIsCompleted(false);
      setYearsHelper('');
    }
  }, [editingInterval, categories, defaultOdometer, isOpen]);

  if (!isOpen) return null;

  const handleApplyYears = () => {
    const yrs = parseInt(yearsHelper, 10);
    if (Number.isNaN(yrs) || yrs <= 0) return;
    const baseStr = getVehicleBaseDate(vehicle) || new Date().toISOString().slice(0, 10);
    const d = new Date(`${baseStr}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return;
    d.setUTCFullYear(d.getUTCFullYear() + yrs);
    setTargetDate(d.toISOString().slice(0, 10));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload =
        intervalType === 'milestone'
          ? {
              custom_name: customName || null,
              interval_type: 'milestone',
              target_odometer: targetOdometer ? parseInt(targetOdometer, 10) : null,
              target_date: targetDate || null,
              is_completed: isCompleted,
              last_service_odometer: lastServiceOdo ? parseInt(lastServiceOdo, 10) : null,
            }
          : {
              custom_name: customName || null,
              interval_type: 'recurring',
              interval_km: intervalKm ? parseInt(intervalKm, 10) : null,
              interval_months: intervalMonths ? parseInt(intervalMonths, 10) : null,
              last_service_date: lastServiceDate || null,
              last_service_odometer: lastServiceOdo ? parseInt(lastServiceOdo, 10) : null,
              target_odometer: null,
              target_date: null,
            };

      if (editingInterval) {
        await apiFetch(`/api/maintenance/intervals/${editingInterval.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/maintenance/intervals', {
          method: 'POST',
          body: JSON.stringify({
            vehicle_id: vehicleId,
            category_id: categoryId,
            ...payload,
          }),
        });
      }
      await onSaved();
      onClose();
    } catch (err: any) {
      alert(err?.message || t('intervalSaveFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const isEditing = Boolean(editingInterval);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in-50 zoom-in-95">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
            {isEditing ? (
              <Edit2 className="w-4 h-4 text-sky-500" />
            ) : intervalType === 'milestone' ? (
              <Flag className="w-4 h-4 text-indigo-500" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            )}
            <span>
              {isEditing
                ? `${t('editPart')}: ${translateCategory(editingInterval?.customName || editingInterval?.categoryName || '')}`
                : t('addPart')}
            </span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Interval Type Switch */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIntervalType('recurring')}
              className={`py-1.5 px-2.5 rounded-lg font-bold transition ${
                intervalType === 'recurring'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t('intervalTypeRecurring')}
            </button>
            <button
              type="button"
              onClick={() => setIntervalType('milestone')}
              className={`py-1.5 px-2.5 rounded-lg font-bold transition ${
                intervalType === 'milestone'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t('intervalTypeMilestone')}
            </button>
          </div>

          {!isEditing && (
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                {t('partName')}
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-sky-500 shadow-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {translateCategory(c.name)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              {t('customName')}
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={t('customNamePlaceholder')}
              className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 shadow-sm"
            />
          </div>

          {intervalType === 'milestone' ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    {t('milestoneTargetKm')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={targetOdometer}
                    onChange={(e) => setTargetOdometer(e.target.value)}
                    placeholder="90000"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-sky-500 shadow-sm"
                  />
                </div>
                <div>
                  <DatePicker
                    label={t('milestoneTargetDate')}
                    value={targetDate}
                    onChange={setTargetDate}
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="block text-slate-600 dark:text-slate-400 font-semibold text-[11px]">
                  {t('milestoneYearsFromReg')}
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={yearsHelper}
                    onChange={(e) => setYearsHelper(e.target.value)}
                    placeholder="6"
                    className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-slate-900 dark:text-white font-bold"
                  />
                  <button
                    type="button"
                    onClick={handleApplyYears}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition"
                  >
                    {t('milestoneApplyYears')}
                  </button>
                </div>
              </div>

              {isEditing && (
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCompleted}
                    onChange={(e) => setIsCompleted(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {t('milestoneCompletedLabel')}
                  </span>
                </label>
              )}
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    {t('intervalDistance')}
                  </label>
                  <input
                    type="number"
                    value={intervalKm}
                    onChange={(e) => setIntervalKm(e.target.value)}
                    placeholder="15000"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-sky-500 shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    {t('intervalTime')}
                  </label>
                  <input
                    type="number"
                    value={intervalMonths}
                    onChange={(e) => setIntervalMonths(e.target.value)}
                    placeholder="12"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-sky-500 shadow-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <DatePicker
                    label={t('lastServiceDate')}
                    value={lastServiceDate}
                    onChange={setLastServiceDate}
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    {t('lastServiceKm')}
                  </label>
                  <input
                    type="number"
                    value={lastServiceOdo}
                    onChange={(e) => setLastServiceOdo(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-1.5 text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:border-sky-500 shadow-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end space-x-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-500 hover:text-slate-800 dark:hover:text-white font-medium"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-accent-600 hover:bg-accent-700 text-white rounded-xl font-bold transition shadow-sm disabled:opacity-50"
            >
              {submitting ? t('saving') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
