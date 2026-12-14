import { useEffect, useState } from "react";
import type { ThemeMode } from "../types/ui";

const STORAGE_KEY = "aegisrag_theme";

function resolveEffectiveTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "light" || mode === "dark") return mode;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

export function useTheme() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") return saved;
    } catch {
      // ignore storage errors
    }
    return "light";
  });

  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() =>
    resolveEffectiveTheme(themeMode)
  );

  useEffect(() => {
    const apply = () => {
      const next = resolveEffectiveTheme(themeMode);
      setResolvedTheme(next);
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", next);
      }
    };

    apply();
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, themeMode);
    } catch {
      // ignore storage errors
    }

    if (themeMode !== "system" || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => apply();
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [themeMode]);

  return { themeMode, resolvedTheme, setThemeMode };
}
