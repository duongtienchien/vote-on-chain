import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { ToastMessage } from '../types/voting';
import { shortenTxHash } from '../utils/format';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  const [copiedHashId, setCopiedHashId] = useState<string | null>(null);

  if (toasts.length === 0) return null;

  const handleCopyHash = async (id: string, txHash: string) => {
    try {
      await navigator.clipboard.writeText(txHash);
      setCopiedHashId(id);
      window.setTimeout(() => setCopiedHashId(null), 1500);
    } catch {
      // Bỏ qua lỗi clipboard
    }
  };

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 sm:bottom-6 sm:right-6"
    >
      {toasts.map((toast) => {
        const styles = {
          success: {
            border: 'border-emerald-400/35',
            iconBg: 'bg-emerald-500/20 text-emerald-300',
            icon: <CheckCircle2 className="h-5 w-5" />,
          },
          error: {
            border: 'border-rose-400/40',
            iconBg: 'bg-rose-500/20 text-rose-300',
            icon: <XCircle className="h-5 w-5" />,
          },
          warning: {
            border: 'border-amber-400/40',
            iconBg: 'bg-amber-500/20 text-amber-300',
            icon: <AlertTriangle className="h-5 w-5" />,
          },
          info: {
            border: 'border-indigo-400/35',
            iconBg: 'bg-indigo-500/20 text-indigo-300',
            icon: <Info className="h-5 w-5" />,
          },
        }[toast.variant];

        return (
          <div
            key={toast.id}
            className={`animate-toast-in pointer-events-auto glass-panel rounded-2xl border ${styles.border} bg-[#0D1425]/95 p-4 shadow-2xl`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${styles.iconBg}`}
              >
                {styles.icon}
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-white">{toast.title}</h4>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  {toast.description}
                </p>

                {toast.txHash && (
                  <button
                    type="button"
                    onClick={() => handleCopyHash(toast.id, toast.txHash!)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-indigo-200 transition hover:border-indigo-400/40 hover:text-white"
                  >
                    <span>Hash: {shortenTxHash(toast.txHash)}</span>
                    {copiedHashId === toast.id ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3 text-slate-400" />
                    )}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Đóng thông báo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
