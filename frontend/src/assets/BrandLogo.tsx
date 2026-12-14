import React from "react";

export interface BrandLogoMarkProps {
  size?: number;
  className?: string;
}

/**
 * Custom AegisRAG geometric mark:
 * Shield silhouette + abstract "A" + teal verification checkmark.
 */
export const AegisLogoMark: React.FC<BrandLogoMarkProps> = ({ size = 28, className = "" }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="12" fill="var(--navy)" />
      <path
        d="M32 10L50 17V31.5C50 43.2 42.3 52.8 32 56C21.7 52.8 14 43.2 14 31.5V17L32 10Z"
        fill="var(--navy-hover)"
        stroke="var(--chart-3)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M32 16.5L21 43.5H26.5L29.2 36.2H34.8L37.5 43.5H43L32 16.5ZM30.7 31.8L32 27.8L33.3 31.8H30.7Z"
        fill="var(--surface)"
      />
      <path
        d="M25 34.5L30.5 40L43 25.5"
        stroke="var(--accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export interface BrandLockupProps {
  collapsed?: boolean;
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const AegisCompactLogo: React.FC<BrandLockupProps> = ({
  collapsed = false,
  subtitle = "RAG Security Platform",
  className = "",
}) => {
  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${className}`}>
      <AegisLogoMark size={28} className="shrink-0" />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
            Aegis<span className="text-[var(--accent)]">RAG</span>
          </div>
          {subtitle && (
            <p className="text-[11px] text-[var(--text-3)] truncate m-0">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export const AegisPrimaryLogo: React.FC<BrandLockupProps> = ({
  subtitle = "Modular Input Screening, Boundary Isolation & Claim Verification",
  size = "md",
  className = "",
}) => {
  const iconSize = size === "lg" ? 36 : size === "sm" ? 24 : 28;
  const titleClass =
    size === "lg" ? "text-[18px]" : size === "sm" ? "text-[13px]" : "text-[15px]";

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <AegisLogoMark size={iconSize} className="shrink-0" />
      <div className="min-w-0">
        <div className={`font-semibold tracking-tight text-[var(--text)] ${titleClass}`}>
          Aegis<span className="text-[var(--accent)]">RAG</span>
        </div>
        {subtitle && (
          <p className="text-[12px] text-[var(--text-2)] m-0 truncate">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};

export const AegisAccessBrandCard: React.FC<{ authMode?: string }> = ({ authMode }) => {
  return (
    <div className="rounded-[6px] p-4 border border-[var(--border)] bg-[var(--surface-2)]">
      <div className="flex items-center gap-3 mb-2">
        <AegisLogoMark size={32} />
        <div>
          <div className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
            Aegis<span className="text-[var(--accent)]">RAG</span> Security Console
          </div>
          <div className="text-[12px] text-[var(--text-2)]">
            Three-Stage Defense-in-Depth &amp; Evidence Verification
          </div>
        </div>
      </div>
      {authMode && (
        <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-[12px]">
          <span className="text-[var(--text-2)]">Backend Auth Policy</span>
          <span className="font-mono px-2 py-0.5 rounded-[4px] bg-[var(--neutral-soft)] text-[var(--text)]">
            {authMode}
          </span>
        </div>
      )}
    </div>
  );
};
