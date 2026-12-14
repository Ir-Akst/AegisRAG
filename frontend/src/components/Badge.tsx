import React from "react";
import { decisionTone } from "../utils/formatters";
import type { Tone } from "../types/ui";
import { cn } from "../utils/cn";

type BadgeVisualTone = Tone | "neutral" | "unavailable";

const TONE_STYLES: Record<
  BadgeVisualTone,
  { bg: string; fg: string; dot: string; borderStyle: string }
> = {
  ok: {
    bg: "var(--success-soft)",
    fg: "var(--success)",
    dot: "var(--success-dot)",
    borderStyle: "border-transparent",
  },
  warn: {
    bg: "var(--warning-soft)",
    fg: "var(--warning)",
    dot: "var(--warning-dot)",
    borderStyle: "border-transparent",
  },
  danger: {
    bg: "var(--danger-soft)",
    fg: "var(--danger)",
    dot: "var(--danger-dot)",
    borderStyle: "border-transparent",
  },
  info: {
    bg: "var(--info-soft)",
    fg: "var(--info)",
    dot: "var(--info-dot)",
    borderStyle: "border-transparent",
  },
  neutral: {
    bg: "var(--neutral-soft)",
    fg: "var(--neutral)",
    dot: "var(--neutral-dot)",
    borderStyle: "border-transparent",
  },
  muted: {
    bg: "var(--neutral-soft)",
    fg: "var(--neutral)",
    dot: "var(--neutral-dot)",
    borderStyle: "border-transparent",
  },
  unavailable: {
    bg: "var(--neutral-soft)",
    fg: "var(--neutral)",
    dot: "var(--neutral-dot)",
    borderStyle: "border-dashed border-[var(--border-strong)]",
  },
};

const EXACT_BADGE_MAP: Record<string, string> = {
  AWAITING_RUN: "Awaiting run",
  NOT_INVOKED: "Not invoked",
  NO_EVIDENCE: "No evidence",
  NO_EVIDENCE_SUPPLIED: "No evidence",
  NO_THREAT_FLAGS: "No threat flags",
  NO_CONFLICT: "No conflict",
  REMOVED_BY_CAP: "Held back (cap)",
  ISOLATED_CLEAN: "Isolated",
  QUARANTINED_AND_ISOLATED: "Quarantined",
  FAIL_CLOSED_ABSTAIN: "Held back",
  ABSTAIN_FAIL_CLOSED: "Held back",
  SKIPPED_G1_BLOCK: "Skipped (G1 block)",
  INSUFFICIENT_EVIDENCE: "Insufficient evidence",
  PARTIALLY_SUPPORTED: "Partially supported",
  FALLBACK_DETERMINISTIC: "Deterministic fallback",
  REAL_MODEL: "Real model",
};

const PRESERVE_ACRONYMS = new Set(["G1", "G2", "G3", "NLI", "SRM", "XML", "JSON", "CPU", "API", "SHA-256", "F1", "F2", "F3", "F4", "F5", "F6", "MSD", "SOC", "CTI"]);

export function formatBadgeLabel(raw: string): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "Unavailable";
  const upper = trimmed.toUpperCase();
  if (EXACT_BADGE_MAP[upper]) return EXACT_BADGE_MAP[upper];

  // If mixed descriptive label (contains spaces, colons, parens, or numbers like "text/plain"), normalize only simple tokens
  if (/^[A-Z0-9_]+$/.test(trimmed)) {
    const words = trimmed.split("_").filter(Boolean);
    return words
      .map((w, idx) => {
        if (PRESERVE_ACRONYMS.has(w)) return w;
        const lower = w.toLowerCase();
        return idx === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
      })
      .join(" ");
  }

  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function resolveBadgeTone(label: string, explicitTone?: Tone): BadgeVisualTone {
  if (explicitTone) return explicitTone;
  const d = String(label || "").trim().toUpperCase();
  if (d.includes("UNAVAILABLE") || d === "AWAITING_RUN" || d === "SKIPPED" || d === "NOT_INVOKED") {
    return "unavailable";
  }
  if (d === "FLAG" || d === "NEUTRAL") {
    return "neutral";
  }
  return decisionTone(label);
}

export interface BadgeProps {
  label: string;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<BadgeProps> = ({ label, tone, dot = true, className }) => {
  const resolved = resolveBadgeTone(label, tone);
  const style = TONE_STYLES[resolved];
  const display = formatBadgeLabel(label);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[12px] font-medium border whitespace-nowrap leading-4",
        style.borderStyle,
        className
      )}
      style={{
        backgroundColor: style.bg,
        color: style.fg,
      }}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: style.dot }}
        />
      )}
      {display}
    </span>
  );
};

export const DecisionBadge: React.FC<BadgeProps> = ({ label, tone, dot = true, className }) => {
  const resolved = resolveBadgeTone(label, tone);
  const style = TONE_STYLES[resolved];
  const display = formatBadgeLabel(label);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[12px] font-medium border whitespace-nowrap leading-4",
        style.borderStyle,
        className
      )}
      style={{
        backgroundColor: style.bg,
        color: style.fg,
      }}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: style.dot }}
        />
      )}
      {display}
    </span>
  );
};
