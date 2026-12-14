import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../utils/cn";

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  options: SelectOption[];
  hint?: string;
}

export const Select: React.FC<SelectProps> = ({ label, options, hint, id, className, ...rest }) => {
  const selectId = id || React.useId();
  return (
    <div className="space-y-1">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-[13px] font-medium text-[var(--text-2)]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          className={cn(
            "w-full h-9 appearance-none rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] pl-3 pr-8 text-[13px] cursor-pointer",
            "focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)]",
            className
          )}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-3)]"
          strokeWidth={1.75}
        />
      </div>
      {hint && <p className="text-[12px] text-[var(--text-3)] m-0">{hint}</p>}
    </div>
  );
};
