import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../utils/cn";

export interface CardProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  refreshing?: boolean;
  children: React.ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  actions,
  refreshing = false,
  children,
  className,
  padding = "md",
}) => {
  const padClass =
    padding === "none"
      ? ""
      : padding === "sm"
        ? "p-3"
        : padding === "lg"
          ? "p-5"
          : "p-4";

  return (
    <section
      className={cn(
        "rounded-[6px] border border-[var(--border)] bg-[var(--surface)]",
        padClass,
        className
      )}
    >
      {(title || subtitle || actions || refreshing) && (
        <header className="flex flex-wrap items-start justify-between gap-3 pb-3 mb-4 border-b border-[var(--border)]">
          <div className="min-w-0">
            {title && (
              <h3 className="text-[15px] font-semibold tracking-tight text-[var(--text)] m-0 flex items-center gap-2">
                <span>{title}</span>
                {refreshing && (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[var(--text-3)] shrink-0"
                    strokeWidth={1.75}
                    aria-label="Refreshing"
                  />
                )}
              </h3>
            )}
            {subtitle && (
              <p className="text-[12px] text-[var(--text-2)] mt-0.5 mb-0">
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
};
