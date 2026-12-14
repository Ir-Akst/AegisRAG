import React from "react";
import { cn } from "../utils/cn";
import type { Tone } from "../types/ui";
import { Tooltip } from "./Tooltip";

export interface MetricCardProps {
  label: string;
  value: string | number | null | undefined;
  subtitle?: string;
  icon?: React.ReactNode;
  tone?: Tone;
  badge?: React.ReactNode;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  badge,
  className,
}) => {
  const rawStr = value === null || value === undefined || value === "" ? "No data yet" : String(value);
  const isEmptyValue =
    value === null ||
    value === undefined ||
    value === "" ||
    rawStr === "—" ||
    rawStr.toLowerCase().includes("unavailable");

  const resolvedSubtitle = isEmptyValue && (!subtitle || /awaiting/i.test(subtitle)) ? "No data yet" : subtitle;

  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between gap-2 min-w-0",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="text-[12px] font-medium text-[var(--text-2)] truncate">
          {label}
        </span>
        {icon && (
          <span className="text-[var(--text-3)] inline-flex items-center shrink-0">
            {icon}
          </span>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2 min-w-0">
        {isEmptyValue ? (
          <Tooltip content={rawStr === "—" ? "No data yet" : rawStr}>
            <span
              className="text-[24px] font-semibold tabular-nums leading-tight text-[var(--text-3)] cursor-help"
              aria-label={rawStr}
            >
              —
            </span>
          </Tooltip>
        ) : (
          <span className="text-[24px] font-semibold tabular-nums tracking-tight leading-tight text-[var(--text)] truncate">
            {value}
          </span>
        )}
        {badge}
      </div>

      {resolvedSubtitle && (
        <p className="text-[12px] text-[var(--text-3)] m-0 truncate">
          {resolvedSubtitle}
        </p>
      )}
    </div>
  );
};
