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
      {label}
    </span>
  );
};

export const DecisionBadge: React.FC<BadgeProps> = ({ label, tone, dot = false, className }) => {
  const resolved = resolveBadgeTone(label, tone);
  const style = TONE_STYLES[resolved];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[12px] font-semibold border font-mono whitespace-nowrap leading-4",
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
      {label}
    </span>
  );
};
