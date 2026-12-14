import React from "react";
import { AlertTriangle, ChevronDown, ChevronRight, Inbox, RefreshCw, X } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../utils/cn";

export const LoadingSkeleton: React.FC<{ lines?: number; className?: string }> = ({
  lines = 3,
  className,
}) => {
  return (
    <div className={cn("space-y-2.5", className)} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-3.5 rounded-[6px] aegis-skeleton"
          style={{ width: idx === lines - 1 ? "64%" : "100%" }}
        />
      ))}
    </div>
  );
};

export const PageSkeleton: React.FC = () => {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading page">
      {/* Title + subtitle bar */}
      <div className="space-y-2">
        <div className="h-6 w-56 rounded-[6px] aegis-skeleton" />
        <div className="h-4 w-96 max-w-full rounded-[6px] aegis-skeleton" />
      </div>

      {/* Stat row / 4 flat blocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[100px] rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between"
          >
            <div className="h-3 w-24 rounded-[6px] aegis-skeleton" />
            <div className="h-7 w-16 rounded-[6px] aegis-skeleton" />
            <div className="h-3 w-32 rounded-[6px] aegis-skeleton" />
          </div>
        ))}
      </div>

      {/* Main content card blocks */}
      <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <div className="h-4 w-44 rounded-[6px] aegis-skeleton" />
        <LoadingSkeleton lines={4} />
      </div>

      <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <div className="h-4 w-52 rounded-[6px] aegis-skeleton" />
        <LoadingSkeleton lines={3} />
      </div>
    </div>
  );
};

export interface LongRunNoticeProps {
  elapsedSeconds: number;
  onCancel: () => void;
  label?: string;
}

export const LongRunNotice: React.FC<LongRunNoticeProps> = ({
  elapsedSeconds,
  onCancel,
  label = "Processing…",
}) => {
  if (elapsedSeconds < 3) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[12px] text-[var(--text-2)]">
      <span className="font-mono tabular-nums">
        {label} ({elapsedSeconds}s elapsed)
      </span>
      <Button
        variant="secondary"
        size="xs"
        onClick={onCancel}
        icon={<X className="w-3 h-3" strokeWidth={1.75} />}
      >
        Cancel
      </Button>
    </div>
  );
};

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        "rounded-[6px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] px-6 py-7 text-center flex flex-col items-center justify-center gap-1.5",
        className
      )}
    >
      <div className="text-[var(--text-3)] mb-0.5">
        {icon || <Inbox className="w-4 h-4" strokeWidth={1.75} />}
      </div>
      <h4 className="text-[13px] font-semibold text-[var(--text)] m-0">{title}</h4>
      <p className="text-[12px] text-[var(--text-2)] max-w-md m-0 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
};

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  technicalDetails?: string;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Request Failed",
  message,
  onRetry,
  technicalDetails,
  className,
}) => {
  const [showTech, setShowTech] = React.useState(false);

  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border)] border-l-2 border-l-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 space-y-2",
        className
      )}
      role="alert"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <AlertTriangle
            className="w-4 h-4 mt-0.5 shrink-0 text-[var(--danger)]"
            strokeWidth={1.75}
          />
          <div className="min-w-0">
            <span className="text-[13px] font-semibold text-[var(--danger)] mr-2">{title}:</span>
            <span className="text-[13px] text-[var(--text)]">{message}</span>
          </div>
        </div>
        {onRetry && (
          <Button
            variant="secondary"
            size="xs"
            onClick={onRetry}
            icon={<RefreshCw className="w-3 h-3" strokeWidth={1.75} />}
          >
            Retry
          </Button>
        )}
      </div>
      {technicalDetails && (
        <div>
          <button
            type="button"
            onClick={() => setShowTech((s) => !s)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer"
          >
            {showTech ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span>Show technical details</span>
          </button>
          {showTech && (
            <pre className="mt-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] p-2 text-[11px] font-mono text-[var(--text-2)] overflow-x-auto max-h-36">
              {technicalDetails}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
