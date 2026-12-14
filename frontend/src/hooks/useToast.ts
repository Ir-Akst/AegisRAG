import { useCallback, useEffect, useRef, useState } from "react";
import type { ToastMessage, Tone } from "../types/ui";

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const dismissToast = useCallback((id: string) => {
    clearTimer();
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      {
        description,
        tone = "info",
        durationMs = 4000,
      }: { description?: string; tone?: Tone; durationMs?: number } = {}
    ) => {
      clearTimer();
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const toast: ToastMessage = { id, title, description, tone, durationMs };
      setToasts([toast]);
      if (durationMs > 0) {
        timerRef.current = window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
          timerRef.current = null;
        }, durationMs);
      }
      return id;
    },
    []
  );

  return { toasts, pushToast, dismissToast };
}
