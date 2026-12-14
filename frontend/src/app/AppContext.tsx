import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AegisRAGApiClient, ApiError } from "../services/apiClient";
import {
  DEMO_AUDIT_LOGS,
  DEMO_HEALTH,
  DEMO_MONITORING,
  DEMO_STATUS,
} from "../services/demoFixtures";
import type {
  AuditQueryResponse,
  MonitoringMetricsResponse,
  SrmHealthEndpointResponse,
  StatusApiResponse,
  SystemHealthResponse,
} from "../types/api";
import type { BackendConnectionState, NotificationItem, ThemeMode, ToastMessage, Tone } from "../types/ui";
import { useTheme } from "../hooks/useTheme";
import { useToast } from "../hooks/useToast";

const TOKEN_KEY = "aegisrag_api_token";

interface AppContextValue {
  api: AegisRAGApiClient;
  apiToken: string;
  setApiToken: (token: string) => void;
  connectionState: BackendConnectionState;
  connectionError: string | null;
  lastUpdated: string | null;
  isRefreshing: boolean;
  demoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  health: SystemHealthResponse | null;
  status: StatusApiResponse | null;
  monitoring: MonitoringMetricsResponse | null;
  srmHealth: SrmHealthEndpointResponse | null;
  auditRecent: AuditQueryResponse | null;
  refreshTelemetry: () => Promise<void>;
  notifications: NotificationItem[];
  unreadCount: number;
  markAllNotificationsRead: () => void;
  pushNotification: (title: string, message: string, tone?: Tone, source?: string) => void;
  themeMode: ThemeMode;
  resolvedTheme: "light" | "dark";
  setThemeMode: (mode: ThemeMode) => void;
  toasts: ToastMessage[];
  pushToast: (
    title: string,
    opts?: { description?: string; tone?: Tone; durationMs?: number }
  ) => string;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [apiToken, setApiTokenState] = useState<string>(() => {
    try {
      return globalThis.sessionStorage?.getItem(TOKEN_KEY) || "";
    } catch {
      return "";
    }
  });

  const tokenRef = useRef(apiToken);
  tokenRef.current = apiToken;

  const setApiToken = useCallback((token: string) => {
    setApiTokenState(token);
    tokenRef.current = token;
    try {
      if (token) {
        globalThis.sessionStorage?.setItem(TOKEN_KEY, token);
      } else {
        globalThis.sessionStorage?.removeItem(TOKEN_KEY);
      }
    } catch {
      // ignore
    }
  }, []);

  const api = useMemo(
    () =>
      new AegisRAGApiClient({
        getToken: () => tokenRef.current,
      }),
    []
  );

  const [demoMode, setDemoMode] = useState(false);
  const [connectionState, setConnectionState] = useState<BackendConnectionState>("checking");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [liveHealth, setLiveHealth] = useState<SystemHealthResponse | null>(null);
  const [liveStatus, setLiveStatus] = useState<StatusApiResponse | null>(null);
  const [liveMonitoring, setLiveMonitoring] = useState<MonitoringMetricsResponse | null>(null);
  const [liveSrmHealth, setLiveSrmHealth] = useState<SrmHealthEndpointResponse | null>(null);
  const [liveAuditRecent, setLiveAuditRecent] = useState<AuditQueryResponse | null>(null);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const { themeMode, resolvedTheme, setThemeMode } = useTheme();
  const { toasts, pushToast, dismissToast } = useToast();

  const pushNotification = useCallback(
    (title: string, message: string, tone: Tone = "info", source = "Console") => {
      const item: NotificationItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        message,
        tone,
        timestamp: new Date().toISOString(),
        read: false,
        source,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 25));
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const refreshTelemetry = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [h, st, mon, srm, aud] = await Promise.all([
        api.getHealth(),
        api.getStatus().catch(() => null),
        api.getMonitoring().catch(() => null),
        api.getSrmHealth().catch(() => null),
        api.getAuditLogs({ page: 1, pageSize: 8 }).catch(() => null),
      ]);
      setLiveHealth(h);
      setLiveStatus(st);
      setLiveMonitoring(mon);
      setLiveSrmHealth(srm);
      setLiveAuditRecent(aud);
      setConnectionState(h.status === "healthy" ? "connected" : "degraded");
      setConnectionError(null);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? `${err.message} (${err.code})`
          : err instanceof Error
            ? err.message
            : "Backend API unreachable";
      setConnectionState("offline");
      setConnectionError(msg);
      setLiveHealth(null);
      setLiveStatus(null);
      setLiveMonitoring(null);
      setLiveSrmHealth(null);
      setLiveAuditRecent(null);
    } finally {
      setIsRefreshing(false);
    }
  }, [api]);

  useEffect(() => {
    void refreshTelemetry();
  }, [refreshTelemetry]);

  const health = demoMode ? DEMO_HEALTH : liveHealth;
  const status = demoMode ? DEMO_STATUS : liveStatus;
  const monitoring = demoMode ? DEMO_MONITORING : liveMonitoring;
  const srmHealth = demoMode
    ? {
        configured_backend: "disabled",
        active_backend: "deterministic_fallback",
        is_fallback: true,
        timeout_seconds: 5.0,
        health: DEMO_HEALTH.srm_health ?? null,
      }
    : liveSrmHealth;
  const auditRecent = demoMode ? DEMO_AUDIT_LOGS : liveAuditRecent;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value: AppContextValue = {
    api,
    apiToken,
    setApiToken,
    connectionState,
    connectionError,
    lastUpdated,
    isRefreshing,
    demoMode,
    setDemoMode,
    health,
    status,
    monitoring,
    srmHealth,
    auditRecent,
    refreshTelemetry,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    pushNotification,
    themeMode,
    resolvedTheme,
    setThemeMode,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside <AppProvider>");
  return ctx;
}
