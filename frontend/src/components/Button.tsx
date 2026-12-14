import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../utils/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "danger" | "ghost";
  size?: "xs" | "sm" | "md" | "lg";
  loading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  icon,
  children,
  className,
  disabled,
  type = "button",
  ...rest
}) => {
  const sizeStyles =
    size === "xs"
      ? "h-7 px-2 text-[12px] rounded-[6px]"
      : size === "sm"
        ? "h-7 px-2.5 text-[12px] rounded-[6px]"
        : size === "lg"
          ? "h-9 px-4 text-[14px] rounded-[6px]"
          : "h-8 px-3 text-[13px] rounded-[6px]";

  const isPrimary = variant === "primary" || variant === "accent";

  const variantClasses = isPrimary
    ? "bg-[var(--primary-btn-bg)] text-[var(--primary-btn-text)] border-[var(--primary-btn-bg)] hover:bg-[var(--primary-btn-hover)]"
    : variant === "danger"
      ? "bg-[var(--danger)] text-[var(--surface)] border-[var(--danger)] hover:brightness-95"
      : variant === "ghost"
        ? "bg-transparent text-[var(--text-2)] border-transparent hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
        : "bg-[var(--surface)] text-[var(--text)] border-[var(--border-strong)] hover:bg-[var(--surface-2)]";

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        sizeStyles,
        variantClasses,
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" strokeWidth={1.75} /> : icon}
      {loading && loadingText ? loadingText : children}
    </button>
  );
};
