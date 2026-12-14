import React, { useState } from "react";
import { AlertCircle, ChevronDown, ChevronRight, Info } from "lucide-react";
import { useAppContext } from "../app/AppContext";
import { DecisionBadge } from "./Badge";
import { Tooltip } from "./Tooltip";
import { cn } from "../utils/cn";

export interface PageHeaderProps {
  title: string;
  subtitle: string;
  stageColor?: string;
  actions?: React.ReactNode;
  showOfflineBanner?: boolean;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  stageColor,
  actions,
  showOfflineBanner = true,
}) => {
  const { connectionState, connectionError, demoMode, refreshTelemetry } = useAppContext();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {stageColor && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: stageColor }}
                aria-hidden="true"
              />
            )}
            <h1 className="text-[20px] font-semibold tracking-tight text-[var(--text)] m-0">
              {title}
            </h1>
          </div>
          <p className="text-[13px] text-[var(--text-2)] mt-0.5 mb-0">{subtitle}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>

      {showOfflineBanner && !demoMode && connectionState === "offline" && (
        <div
          role="alert"
          className="rounded-[6px] border border-[var(--border)] bg-[var(--danger-soft)] text-[var(--danger)] px-3 py-2 text-[13px] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className="truncate">
              Backend offline — live actions need a backend connection ({connectionError || "API unreachable"}).
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refreshTelemetry()}
            className="text-[12px] font-medium underline shrink-0 cursor-pointer text-[var(--danger)]"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
};

export interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  subtitle,
  defaultOpen = false,
  children,
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] overflow-hidden",
        className
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-[13px] font-medium text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors duration-150 cursor-pointer"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[var(--text-3)]" strokeWidth={1.75} />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[var(--text-3)]" strokeWidth={1.75} />
          )}
          <span className="truncate">{title}</span>
        </span>
        {subtitle && (
          <span className="text-[12px] font-normal text-[var(--text-3)] shrink-0">{subtitle}</span>
        )}
      </button>
      {open && (
        <div className="p-3 border-t border-[var(--border)] bg-[var(--surface)] space-y-3">
          {children}
        </div>
      )}
    </div>
  );
};

export interface ClampTextProps {
  text: string;
  lines?: 2 | 3 | 4;
  className?: string;
}

export const ClampText: React.FC<ClampTextProps> = ({ text, lines = 3, className }) => {
  const [expanded, setExpanded] = useState(false);
  const safe = text || "—";
  const isLong = safe.length > 180 || safe.split("\n").length > lines;

  return (
    <div className={cn("space-y-1", className)}>
      <p
        className={cn(
          "m-0 text-[13px] text-[var(--text)] leading-relaxed break-words",
          !expanded && (lines === 2 ? "line-clamp-2" : lines === 4 ? "line-clamp-4" : "line-clamp-3")
        )}
      >
        {safe}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((prev) => !prev);
          }}
          className="text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
};

export const InfoHint: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  return (
    <Tooltip content={text}>
      <button
        type="button"
        aria-label={text}
        className={cn(
          "inline-flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text)] cursor-help align-middle",
          className
        )}
      >
        <Info className="w-3.5 h-3.5" strokeWidth={1.75} />
      </button>
    </Tooltip>
  );
};

export interface ResultVerdictBannerProps {
  headline: string;
  badgeLabel: string;
  badgeTone?: "ok" | "warn" | "danger" | "info" | "muted";
  description?: string;
  settingsUsed?: string;
  children?: React.ReactNode;
}

export const ResultVerdictBanner: React.FC<ResultVerdictBannerProps> = ({
  headline,
  badgeLabel,
  badgeTone,
  description,
  settingsUsed,
  children,
}) => {
  return (
    <section className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-[18px] font-semibold tracking-tight text-[var(--text)]">
            {headline}
          </div>
          {description && <p className="text-[13px] text-[var(--text-2)] m-0">{description}</p>}
        </div>
        <DecisionBadge label={badgeLabel} tone={badgeTone} />
      </div>

      {children}

      {settingsUsed && (
        <div className="pt-2 border-t border-[var(--border)] text-[12px] text-[var(--text-3)] font-mono">
          Settings used: {settingsUsed}
        </div>
      )}
    </section>
  );
};
