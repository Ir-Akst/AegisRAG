import type { MonitoringMetricsResponse, SignalDetailView } from "../types/api";
import type { Tone } from "../types/ui";

export const SIGNAL_ORDER = [
  "perplexity",
  "embedding_norm",
  "query_match",
  "instruction_content",
  "consensus_deviation",
  "provenance",
] as const;

export const SIGNAL_LABELS: Record<string, string> = {
  perplexity: "F1 — Source Credibility / Perplexity",
  embedding_norm: "F2 — Embedding Norm",
  query_match: "F3 — Query-Text Alignment",
  instruction_content: "F4 — Instruction Pattern Detection",
  consensus_deviation: "F5 — Cross-Source Consensus & Conflict",
  provenance: "F6 — Provenance & Freshness",
};

export interface FormattedSignalDisplay {
  statusText: string;
  valueText: string;
  weightText: string;
  tone: Tone;
}

export function formatSignalDisplay(signal?: SignalDetailView | null): FormattedSignalDisplay {
  if (!signal || !signal.available || signal.value === null || signal.value === undefined) {
    return {
      statusText: (signal && signal.status) || "UNAVAILABLE",
      valueText: "Unavailable (—)",
      weightText: signal
        ? `${Number(signal.effective_weight || 0).toFixed(2)} / ${Number(signal.configured_weight || 0).toFixed(2)}`
        : "0.00 / 0.00",
      tone: "muted",
    };
  }
  const v = Number(signal.value);
  return {
    statusText: signal.status || "AVAILABLE",
    valueText: v.toFixed(4),
    weightText: `${Number(signal.effective_weight || 0).toFixed(2)} / ${Number(signal.configured_weight || 0).toFixed(2)}`,
    tone: v >= 0.65 ? "ok" : v >= 0.4 ? "warn" : "danger",
  };
}

export function formatPercentileMetric(
  monitoring: MonitoringMetricsResponse | null | undefined,
  key: "latency_p50_ms" | "latency_p95_ms" | "latency_p99_ms"
): string {
  if (!monitoring) return "Unavailable";
  if (!monitoring.percentiles_available) {
    const count = monitoring.latency_sample_count ?? 0;
    const minReq = monitoring.min_percentile_samples ?? 5;
    return `Unavailable (< ${minReq} obs; current=${count})`;
  }
  const val = monitoring[key];
  return val === null || val === undefined ? "Unavailable" : `${Number(val).toFixed(2)} ms`;
}

export function decisionTone(decision: string | null | undefined): Tone {
  const d = String(decision || "").toUpperCase();
  if (
    [
      "ALLOW",
      "CLEAN",
      "SUPPORTED",
      "SUPPORTS",
      "VERIFIED",
      "OK",
      "HEALTHY",
      "ACTIVE",
      "READY",
      "ENTAILMENT",
      "ASSESSMENT_SUCCESS",
      "PASS",
    ].includes(d)
  ) {
    return "ok";
  }
  if (
    [
      "FLAG",
      "UNCERTAIN",
      "PARTIALLY_SUPPORTED",
      "ABSTAIN",
      "ABSTAINED",
      "DEGRADED",
      "FALLBACK",
      "FALLBACK_DETERMINISTIC",
      "NEUTRAL",
      "INSUFFICIENT",
      "INSUFFICIENT_EVIDENCE",
      "NOT_ENOUGH_EVIDENCE",
      "SUSPICIOUS",
      "NO_EVIDENCE_SUPPLIED",
      "EVIDENCE_FILTERED_PRE_MSD",
      "QUARANTINED",
    ].includes(d)
  ) {
    return "warn";
  }
  if (
    [
      "BLOCK",
      "BLOCKED",
      "POISONED",
      "CONTRADICTED",
      "CONTRADICTION",
      "ERROR",
      "NOT_READY",
      "UNAVAILABLE",
      "OFFLINE",
      "COMPROMISED",
      "EVIDENCE_INVALID",
      "ASSESSMENT_FAILED",
      "FAIL",
    ].includes(d)
  ) {
    return "danger";
  }
  return "muted";
}

export function formatNumber(val: number | null | undefined, digits = 0): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "Unavailable";
  return val.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatDurationSeconds(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) return "Unavailable";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m ${rem}s`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
}

export function formatTimestamp(ts: string | null | undefined): string {
  if (!ts) return "—";
  const dt = new Date(ts);
  if (Number.isNaN(dt.getTime())) return ts;
  return dt.toLocaleString();
}

export function truncateHash(hash: string | null | undefined, length = 12): string {
  if (!hash) return "—";
  if (hash.length <= length) return hash;
  return `${hash.slice(0, length)}…`;
}
