import React from "react";
import { cn } from "../utils/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  hint,
  error,
  leftIcon,
  id,
  className,
  ...rest
}) => {
  const inputId = id || React.useId();
  return (
    <div className="space-y-1">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-medium text-[var(--text-2)]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-3)]">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          className={cn(
            "w-full h-9 rounded-[6px] border bg-[var(--surface)] text-[var(--text)] px-3 text-[14px] transition-colors duration-150",
            "placeholder:text-[var(--text-3)]",
            "focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)]",
            error ? "border-[var(--danger)]" : "border-[var(--border-strong)]",
            Boolean(leftIcon) && "pl-8",
            className
          )}
          {...rest}
        />
      </div>
      {error && <p className="text-[12px] text-[var(--danger)] m-0">{error}</p>}
      {!error && hint && <p className="text-[12px] text-[var(--text-3)] m-0">{hint}</p>}
    </div>
  );
};

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  monospace?: boolean;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  hint,
  error,
  monospace = false,
  id,
  className,
  ...rest
}) => {
  const inputId = id || React.useId();
  return (
    <div className="space-y-1">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-medium text-[var(--text-2)]"
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn(
          "w-full rounded-[6px] border bg-[var(--surface)] text-[var(--text)] px-3 py-2 transition-colors duration-150 resize-y min-h-[84px]",
          monospace ? "font-mono text-[13px] max-h-[200px] overflow-y-auto" : "text-[14px]",
          "placeholder:text-[var(--text-3)]",
          "focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)]",
          error ? "border-[var(--danger)]" : "border-[var(--border-strong)]",
          className
        )}
        {...rest}
      />
      {error && <p className="text-[12px] text-[var(--danger)] m-0">{error}</p>}
      {!error && hint && <p className="text-[12px] text-[var(--text-3)] m-0">{hint}</p>}
    </div>
  );
};
