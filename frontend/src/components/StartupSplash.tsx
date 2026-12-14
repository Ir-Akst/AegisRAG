import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { AegisPrimaryLogo } from "../assets/BrandLogo";
import type { BackendConnectionState } from "../types/ui";

interface BootStage {
  id: string;
  code: string;
  label: string;
  detail: string;
  color: string;
  thresholdPct: number;
}

const BOOT_STAGES: BootStage[] = [
  {
    id: "g1",
    code: "G1",
    label: "Input Guardrail",
    detail: "Prompt & Unicode check",
    color: "var(--stage-g1)",
    thresholdPct: 20,
  },
  {
    id: "g2",
    code: "G2",
    label: "Multi-Signal Detector",
    detail: "Passage trust (F1–F6)",
    color: "var(--stage-g2)",
    thresholdPct: 45,
  },
  {
    id: "fw",
    code: "FW",
    label: "Boundary Firewall",
    detail: "Context & XML isolation",
    color: "var(--stage-fw)",
    thresholdPct: 70,
  },
  {
    id: "g3",
    code: "G3",
    label: "Claim Verifier",
    detail: "Grounded evidence check",
    color: "var(--stage-g3)",
    thresholdPct: 90,
  },
];

export interface StartupSplashProps {
  durationMs?: number;
  connectionState?: BackendConnectionState;
  onComplete: () => void;
}

export const StartupSplash: React.FC<StartupSplashProps> = ({
  durationMs = 3000,
  connectionState = "checking",
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (durationMs <= 0) {
      setProgress(100);
      onComplete();
      return;
    }

    const intervalMs = 50;
    const totalTicks = Math.max(1, Math.round(durationMs / intervalMs));
    let tick = 0;

    const timer = window.setInterval(() => {
      tick += 1;
      const pct = Math.min(100, Math.round((tick / totalTicks) * 100));
      setProgress(pct);
      if (tick >= totalTicks) {
        window.clearInterval(timer);
        onComplete();
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [durationMs, onComplete]);

  const statusText =
    connectionState === "connected"
      ? "Backend connected"
      : connectionState === "degraded"
        ? "Backend degraded"
        : connectionState === "offline"
          ? "Backend offline — ready in local view"
          : "Checking backend connection…";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading AegisRAG console"
      className="min-h-screen w-full bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-6"
    >
      <div className="w-full max-w-[440px] rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <AegisPrimaryLogo />
          <button
            type="button"
            onClick={onComplete}
            className="text-[12px] font-medium text-[var(--text-3)] hover:text-[var(--text)] cursor-pointer px-2 py-1 rounded-[4px] hover:bg-[var(--surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Skip
          </button>
        </div>

        {/* 4 Stage Readiness Checklist */}
        <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] divide-y divide-[var(--border)]">
          {BOOT_STAGES.map((stage) => {
            const ready = progress >= stage.thresholdPct;
            return (
              <div
                key={stage.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: stage.color }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] font-semibold text-[var(--text-3)] w-6 shrink-0">
                    {stage.code}
                  </span>
                  <div className="min-w-0 truncate">
                    <span className="font-medium text-[var(--text)]">{stage.label}</span>
                    <span className="text-[12px] text-[var(--text-3)] ml-1.5 hidden sm:inline">
                      · {stage.detail}
                    </span>
                  </div>
                </div>
                {ready ? (
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 text-[var(--success)]"
                    strokeWidth={1.75}
                    aria-label={`${stage.label} ready`}
                  />
                ) : (
                  <Loader2
                    className="w-3.5 h-3.5 shrink-0 animate-spin text-[var(--text-3)]"
                    strokeWidth={1.75}
                    aria-label={`${stage.label} initializing`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Clean 3s Progress Bar */}
        <div className="space-y-2">
          <div className="h-1.5 w-full rounded-full bg-[var(--neutral-soft)] overflow-hidden">
            <div
              className="h-full bg-[var(--navy)] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-2)]">
            <span className="truncate">{statusText}</span>
            <span className="font-mono tabular-nums text-[var(--text-3)] shrink-0">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
