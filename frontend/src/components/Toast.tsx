import React from "react";
import { AlertCircle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";
import type { ToastMessage } from "../types/ui";

export interface ToastViewportProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastViewport: React.FC<ToastViewportProps> = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.tone === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--success)]" strokeWidth={1.75} />
          ) : t.tone === "danger" ? (
            <ShieldAlert className="w-4 h-4 shrink-0 text-[var(--danger)]" strokeWidth={1.75} />
          ) : t.tone === "warn" ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-[var(--warning)]" strokeWidth={1.75} />
          ) : (
            <Info className="w-4 h-4 shrink-0 text-[var(--info)]" strokeWidth={1.75} />
          );

        return (
          <div
            key={t.id}
            className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 flex items-start gap-2.5"
            style={{ boxShadow: "var(--shadow-overlay)" }}
          >
            {icon}
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-semibold text-[var(--text)]">{t.title}</div>
              {t.description && (
                <div className="text-[12px] mt-0.5 break-words text-[var(--text-2)]">
                  {t.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded-[4px] text-[var(--text-3)] hover:bg-[var(--surface-2)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
