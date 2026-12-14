import React from "react";
import { CheckCircle2, FileText, Shield, ShieldAlert } from "lucide-react";
import type { EvidenceItemView, G3ClaimView, SignalDetailView } from "../types/api";
import { formatSignalDisplay, SIGNAL_LABELS } from "../utils/formatters";
import { DecisionBadge, StatusBadge } from "./Badge";
import { cn } from "../utils/cn";

export interface PipelineStageCardProps {
  stageCode: string;
  title: string;
  subtitle: string;
  statusLabel: string;
  highlights: string[];
  badgeText?: string;
  stageColor?: string;
  selected?: boolean;
  onClick?: () => void;
  icon?: React.ReactNode;
}

export const PipelineStageCard: React.FC<PipelineStageCardProps> = ({
  stageCode,
  title,
  subtitle,
  statusLabel,
  highlights,
  badgeText,
  stageColor,
  selected = false,
  onClick,
  icon,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "text-left w-full rounded-[6px] border p-4 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-3 bg-[var(--surface)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
        selected
          ? "border-[var(--navy)]"
          : "border-[var(--border)] hover:border-[var(--border-strong)]"
      )}
      style={
        stageColor
          ? { borderTopWidth: "3px", borderTopColor: stageColor }
          : undefined
      }
    >
      <div className="space-y-2 w-full">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider font-mono text-[var(--text-3)]">
            {stageColor && (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: stageColor }}
                aria-hidden="true"
              />
            )}
            {icon || <Shield className="w-4 h-4 text-[var(--text-3)]" strokeWidth={1.75} />}
            {stageCode}
          </span>
          <StatusBadge label={statusLabel} />
        </div>

        <div>
          <h4 className="text-[14px] font-semibold text-[var(--text)] m-0">{title}</h4>
          <p className="text-[12px] text-[var(--text-2)] mt-0.5 mb-0">{subtitle}</p>
        </div>

        <ul className="space-y-1 m-0 pl-0 list-none pt-1">
          {highlights.map((item) => (
            <li
              key={item}
              className="text-[12px] text-[var(--text-2)] flex items-start gap-1.5"
            >
              <span className="w-1 h-1 rounded-full mt-2 shrink-0 bg-[var(--text-3)]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {badgeText && (
        <div className="pt-2 border-t border-[var(--border)] w-full flex items-center justify-between text-[12px]">
          <span className="font-mono text-[var(--text-2)]">{badgeText}</span>
          <span className="text-[var(--accent)] font-medium">Inspect</span>
        </div>
      )}
    </button>
  );
};

export interface SecuritySignalCardProps {
  signalKey: string;
  signal?: SignalDetailView;
}

export const SecuritySignalCard: React.FC<SecuritySignalCardProps> = ({ signalKey, signal }) => {
  const formatted = formatSignalDisplay(signal);
  const label = SIGNAL_LABELS[signalKey] || signal?.signal_name || signalKey;

  return (
    <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[12px] font-semibold text-[var(--text)]">{label}</div>
        <StatusBadge label={formatted.statusText} />
      </div>

      <div className="flex items-baseline justify-between gap-2 pt-0.5">
        <span
          className={cn(
            "text-[13px] font-mono font-semibold tabular-nums",
            formatted.tone === "muted" ? "text-[var(--text-3)]" : "text-[var(--text)]"
          )}
        >
          {formatted.valueText}
        </span>
        <span className="text-[11px] font-mono text-[var(--text-3)]">
          w_eff/w_cfg: {formatted.weightText}
        </span>
      </div>

      {signal?.explanation && (
        <p className="text-[12px] text-[var(--text-2)] m-0 leading-snug">{signal.explanation}</p>
      )}
      {signal?.is_heuristic && (
        <span className="inline-block text-[11px] font-mono px-1.5 py-0.5 rounded-[4px] bg-[var(--neutral-soft)] text-[var(--text-3)]">
          heuristic signal
        </span>
      )}
    </div>
  );
};

export const EvidenceCard: React.FC<{ item: EvidenceItemView }> = ({ item }) => {
  return (
    <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 shrink-0 text-[var(--text-3)]" strokeWidth={1.75} />
          <span className="text-[12px] font-mono font-semibold text-[var(--text)] truncate">
            {item.doc_id}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusBadge label={item.provenance || "unknown"} tone="info" dot={false} />
          {item.source_id && (
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-[4px] border border-[var(--border)] text-[var(--text-2)]">
              {item.source_id}
            </span>
          )}
        </div>
      </div>
      <p className="text-[13px] text-[var(--text)] m-0 leading-relaxed">{item.text_preview}</p>
      {Object.keys(item.metadata || {}).length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {Object.entries(item.metadata).map(([k, v]) => (
            <span
              key={k}
              className="text-[11px] font-mono px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-2)] text-[var(--text-2)]"
            >
              {k}={String(v)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const ClaimVerificationCard: React.FC<{ claim: G3ClaimView }> = ({ claim }) => {
  const verdict = claim.verdict || claim.outcome || "UNCERTAIN";
  const isSupported = ["SUPPORTED", "SUPPORTS", "ENTAILMENT"].includes(verdict.toUpperCase());
  const isContradicted = ["CONTRADICTED", "CONTRADICTION"].includes(verdict.toUpperCase());

  return (
    <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0">
          {isSupported ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[var(--success)]" strokeWidth={1.75} />
          ) : isContradicted ? (
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-[var(--danger)]" strokeWidth={1.75} />
          ) : (
            <Shield className="w-4 h-4 mt-0.5 shrink-0 text-[var(--warning)]" strokeWidth={1.75} />
          )}
          <div className="min-w-0">
            <span className="text-[11px] font-mono uppercase text-[var(--text-3)]">
              {claim.claim_id}
            </span>
            <p className="text-[13px] font-medium text-[var(--text)] m-0">{claim.claim_text}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[12px] font-mono tabular-nums text-[var(--text-2)]">
            {(claim.confidence * 100).toFixed(1)}%
          </span>
          <DecisionBadge label={verdict} />
        </div>
      </div>

      {claim.explanation && (
        <p className="text-[12px] text-[var(--text-2)] m-0 leading-relaxed">{claim.explanation}</p>
      )}

      {((claim.supporting_doc_ids && claim.supporting_doc_ids.length > 0) ||
        (claim.contradicting_doc_ids && claim.contradicting_doc_ids.length > 0)) && (
        <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono">
          {claim.supporting_doc_ids?.map((id) => (
            <span
              key={`sup-${id}`}
              className="px-1.5 py-0.5 rounded-[4px] bg-[var(--success-soft)] text-[var(--success)]"
            >
              + {id}
            </span>
          ))}
          {claim.contradicting_doc_ids?.map((id) => (
            <span
              key={`con-${id}`}
              className="px-1.5 py-0.5 rounded-[4px] bg-[var(--danger-soft)] text-[var(--danger)]"
            >
              − {id}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
