import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] lg:bottom-4 inset-x-3 sm:left-auto sm:right-4 z-50 flex flex-col gap-2 pointer-events-none sm:max-w-sm sm:w-full">
      {toasts.map((toast) => {
        let bg = 'bg-white border-slate-200 text-slate-900';
        let Icon = CheckCircle2;
        let iconColor = 'text-emerald-600';

        if (toast.type === 'warning') {
          bg = 'bg-amber-50 border-amber-200 text-amber-950';
          Icon = AlertTriangle;
          iconColor = 'text-amber-600';
        } else if (toast.type === 'error') {
          bg = 'bg-rose-50 border-rose-200 text-rose-950';
          Icon = AlertCircle;
          iconColor = 'text-rose-600';
        } else if (toast.type === 'info') {
          bg = 'bg-indigo-50 border-indigo-200 text-slate-900';
          Icon = Info;
          iconColor = 'text-indigo-700';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border shadow-sm transition-colors ${bg}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
              <p className="text-xs font-medium leading-snug">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup pesan"
              className="rounded-lg p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-900/5 transition-colors cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
