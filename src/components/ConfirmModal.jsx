import React from 'react';
import { X } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title,
  description,
  icon: Icon,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'red', // 'red' | 'amber' | 'emerald'
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children
}) {
  if (!isOpen) return null;

  const confirmStyles = {
    red: 'bg-[#E50914] hover:bg-red-700 text-white',
    amber: 'bg-amber-400 hover:bg-amber-500 text-slate-950',
    emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white'
  };

  const iconBgStyles = {
    red: 'bg-red-50 border-red-200 text-[#E50914]',
    amber: 'bg-amber-50 border-amber-200 text-amber-600',
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-600'
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {Icon && (
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                  iconBgStyles[confirmVariant] || iconBgStyles.red
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div>
              <h3 className="text-base font-black text-slate-900 font-heading">{title}</h3>
              {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {children && <div className="text-xs text-slate-700">{children}</div>}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-extrabold text-slate-800 cursor-pointer transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={confirmDisabled}
            onClick={onConfirm}
            className={`py-2.5 rounded-xl text-xs font-black shadow-sm cursor-pointer transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
              confirmStyles[confirmVariant] || confirmStyles.red
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
