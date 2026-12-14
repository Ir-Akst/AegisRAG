import { useCallback, useState } from "react";
import type { ToastMessage, Tone } from "../types/ui";

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, { description, tone = "info", durationMs = 4500 }: { description?: string; tone?: Tone; durationMs?: number } = {}) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const toast: ToastMessage = { id, title, description, tone, durationMs };
      setToasts((prev) => [...prev.slice(-4), toast]);
      if (durationMs > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, durationMs);
      }
      return id;
    },
    []
  );

  return { toasts, pushToast, dismissToast };
}
