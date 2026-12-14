import React from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../utils/cn";

export const LoadingSkeleton: React.FC<{ lines?: number; className?: string }> = ({
  lines = 3,
  className,
}) => {
  return (
    <div className={cn("animate-pulse space-y-2", className)} aria-busy="true">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-3.5 rounded-[4px] bg-[var(--surface-2)]"
          style={{ width: idx === lines - 1 ? "68%" : "100%" }}
        />
      ))}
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
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Backend Telemetry Unavailable",
  message,
  onRetry,
  className,
}) => {
  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border)] border-l-2 border-l-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 flex items-center justify-between gap-3",
        className
      )}
      role="alert"
    >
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
  );
};
