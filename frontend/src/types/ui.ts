export type ThemeMode = "light" | "dark" | "system";

export type Tone = "ok" | "warn" | "danger" | "info" | "muted";

export type BackendConnectionState = "checking" | "connected" | "degraded" | "offline";

export type PipelineStageId = "g1" | "g2" | "firewall" | "g3";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  tone: Tone;
  timestamp: string;
  read: boolean;
  source?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: Tone;
  durationMs?: number;
}
