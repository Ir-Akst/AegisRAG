import React, { useState } from "react";

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 px-2 py-1 rounded-[4px] text-[11px] font-medium whitespace-nowrap pointer-events-none bg-[var(--primary-btn-bg)] text-[var(--primary-btn-text)] border border-[var(--border)]"
          style={{ boxShadow: "var(--shadow-overlay)" }}
        >
          {content}
        </span>
      )}
    </span>
  );
};
