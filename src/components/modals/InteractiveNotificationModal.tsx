import React from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Info,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';

export interface InteractivePopupData {
  id: string;
  type: 'success' | 'warning' | 'info' | 'order' | 'stock';
  title: string;
  message: string;
  subMessage?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  metaData?: Record<string, any>;
}

interface InteractiveNotificationModalProps {
  data: InteractivePopupData | null;
  onClose: () => void;
}

export const InteractiveNotificationModal: React.FC<InteractiveNotificationModalProps> = ({
  data,
  onClose,
}) => {
  if (!data) return null;

  const getHeaderStyle = () => {
    switch (data.type) {
      case 'success':
        return {
          iconWrap: 'bg-emerald-50 border-emerald-200 text-emerald-700',
          btnBg: 'bg-emerald-700 hover:bg-emerald-800',
          icon: <CheckCircle2 className="h-5 w-5" />,
          label: 'Selesai',
        };
      case 'warning':
      case 'stock':
        return {
          iconWrap: 'bg-amber-50 border-amber-200 text-amber-700',
          btnBg: 'bg-amber-700 hover:bg-amber-800',
          icon: <AlertTriangle className="h-5 w-5" />,
          label: 'Stok perlu dicek',
        };
      case 'order':
        return {
          iconWrap: 'bg-orange-50 border-orange-200 text-orange-700',
          btnBg: 'bg-orange-700 hover:bg-orange-800',
          icon: <ShoppingBag className="h-5 w-5" />,
          label: 'Pesanan baru',
        };
      case 'info':
      default:
        return {
          iconWrap: 'bg-slate-100 border-slate-200 text-slate-700',
          btnBg: 'bg-slate-900 hover:bg-slate-800',
          icon: <Info className="h-5 w-5" />,
          label: 'Info',
        };
    }
  };

  const style = getHeaderStyle();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="relative flex flex-col w-full max-w-md rounded-xl bg-white border border-slate-200 overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${style.iconWrap}`}>
              {style.icon}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">{style.label}</p>
              <h3 className="text-sm font-semibold text-slate-900 truncate">{data.title}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemberitahuan"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-3">
          <p className="text-sm text-slate-700 leading-relaxed">{data.message}</p>

          {data.subMessage && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 leading-relaxed">
              {data.subMessage}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 flex items-center justify-end gap-2">
          {data.secondaryActionLabel && (
            <button
              type="button"
              onClick={() => {
                data.onSecondaryAction?.();
                onClose();
              }}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {data.secondaryActionLabel}
            </button>
          )}

          {data.actionLabel ? (
            <button
              type="button"
              onClick={() => {
                data.onAction?.();
                onClose();
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 ${style.btnBg}`}
            >
              <span>{data.actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Tutup
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
