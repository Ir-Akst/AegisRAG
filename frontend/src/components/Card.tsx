import React from "react";
import { cn } from "../utils/cn";

export interface CardProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  actions,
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
      {(title || subtitle || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 pb-3 mb-4 border-b border-[var(--border)]">
          <div className="min-w-0">
            {title && (
              <h3 className="text-[15px] font-semibold tracking-tight text-[var(--text)] m-0">
                {title}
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
