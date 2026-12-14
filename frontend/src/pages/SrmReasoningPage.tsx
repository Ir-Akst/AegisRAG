import React, { useMemo, useState } from "react";
import { AlertTriangle, BrainCircuit } from "lucide-react";
import {
  Card,
  ClampText,
  CollapsibleSection,
  DecisionBadge,
  EmptyState,
  InfoHint,
  JsonViewer,
  MetricCard,
  PageHeader,
  PageSkeleton,
  ResultVerdictBanner,
  StatusBadge,
  Tabs,
} from "../components";
import { useAppContext } from "../app/AppContext";
import { formatTimestamp } from "../utils/formatters";

export const SrmReasoningPage: React.FC = () => {
  const { srmHealth, status, health, auditRecent, connectionState, isRefreshing } = useAppContext();
  const [activeTab, setActiveTab] = useState("summary");

  const backendHealth = srmHealth?.health || health?.srm_health;

  const recentFailures = useMemo(() => {
    return (auditRecent?.items || []).filter(
      (item) =>
        item.component.toLowerCase().includes("srm") ||
        item.decision.toUpperCase().includes("ERROR") ||
        item.decision.toUpperCase().includes("TIMEOUT") ||
        item.explanation.toLowerCase().includes("timeout") ||
        item.explanation.toLowerCase().includes("fallback")
    );
  }, [auditRecent]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="SRM / Reasoning Engine"
        subtitle="Check whether the local reasoning model is active or running in fallback mode."
      />

      {connectionState === "checking" && !srmHealth && !status ? (
        <PageSkeleton />
      ) : !srmHealth && !status ? (
        <EmptyState
          title="Reasoning Engine Status Unavailable"
          description="Connect to the backend API to inspect model readiness, fallback status, and checkpoint checks."
          icon={<BrainCircuit className="w-4 h-4" strokeWidth={1.75} />}
        />
      ) : (
        <div className="space-y-4">
          <ResultVerdictBanner
            headline={
              srmHealth?.is_fallback
                ? "Running in safe deterministic fallback mode"
                : backendHealth?.available
                  ? "Local reasoning model active and verified"
                  : "Reasoning model currently unavailable"
            }
            badgeLabel={srmHealth?.is_fallback ? "FALLBACK" : backendHealth?.available ? "ACTIVE" : "UNAVAILABLE"}
            badgeTone={srmHealth?.is_fallback ? "warn" : backendHealth?.available ? "ok" : "muted"}
            settingsUsed={`Backend: ${srmHealth?.configured_backend || status?.srm_backend_configured || "—"} · Timeout: ${srmHealth ? `${srmHealth.timeout_seconds} s` : "—"} · Verification: ${status?.verification_mode || "—"}`}
          >
            {/* Max 4 Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <MetricCard
                label="Engine Status"
                value={backendHealth ? (backendHealth.available ? "Ready" : "Unavailable") : "Unavailable"}
                badge={
                  backendHealth ? (
                    <StatusBadge
                      label={backendHealth.available ? "AVAILABLE" : "UNAVAILABLE"}
                      tone={backendHealth.available ? "ok" : "danger"}
                    />
                  ) : undefined
                }
                icon={<BrainCircuit className="w-4 h-4" strokeWidth={1.75} />}
              />
              <MetricCard
                label="Configured Backend"
                value={srmHealth?.configured_backend || status?.srm_backend_configured || "Unavailable"}
                subtitle="Supported: disabled | hf_local"
              />
              <MetricCard
                label="Execution Mode"
                value={srmHealth?.is_fallback ? "Fallback" : "Active Model"}
                subtitle={srmHealth?.is_fallback ? "Deterministic rules" : "Real local checkpoint"}
              />
              <MetricCard
                label="Timeout Limit"
                value={srmHealth ? `${srmHealth.timeout_seconds} s` : "Unavailable"}
                subtitle="Holds back safely on timeout"
              />
            </div>
          </ResultVerdictBanner>

          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: "summary", label: "Summary", badge: recentFailures.length || undefined },
              { id: "details", label: "Details" },
              { id: "raw", label: "Raw JSON" },
            ]}
          />

          {activeTab === "summary" && (
            <Card
              title="Recent Engine Timeouts & Fallback Events"
              subtitle="Audit entries showing reasoning timeouts or fallback switches."
              refreshing={isRefreshing}
            >
              {recentFailures.length === 0 ? (
                <EmptyState
                  title="No Failures or Timeouts Recorded"
                  description="No recent error or timeout events detected in the audit stream."
                  icon={<AlertTriangle className="w-4 h-4" />}
                />
              ) : (
                <div className="space-y-2.5">
                  {recentFailures.slice(0, 10).map((ev) => (
                    <div
                      key={`${ev.seq}-${ev.entry_hash}`}
                      className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <DecisionBadge label={ev.decision} />
                        <span className="font-mono text-[12px] text-[var(--text-3)]">
                          {formatTimestamp(ev.timestamp)}
                        </span>
                      </div>
                      <ClampText text={ev.explanation || ev.outcome} lines={3} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === "details" && (
            <Card
              title="Model Information & Checkpoint Integrity"
              subtitle="Reports verified weights and real compute configuration."
              refreshing={isRefreshing}
            >
              <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-[13px] m-0">
                <dt className="text-[var(--text-2)]">Active Backend</dt>
                <dd className="m-0 font-mono font-semibold">{backendHealth?.backend_name || "Unavailable"}</dd>

                <dt className="text-[var(--text-2)]">Model Identifier</dt>
                <dd className="m-0 font-mono">{backendHealth?.model_name || "Unavailable"}</dd>

                <dt className="text-[var(--text-2)]">Real Neural Model</dt>
                <dd className="m-0 font-mono">{backendHealth ? String(backendHealth.is_real_model) : "Unavailable"}</dd>

                <dt className="text-[var(--text-2)]">Initialized / Available</dt>
                <dd className="m-0 font-mono">
                  {backendHealth ? `${backendHealth.initialized} / ${backendHealth.available}` : "Unavailable"}
                </dd>

                <dt className="text-[var(--text-2)]">Compute Device</dt>
                <dd className="m-0 font-mono">{backendHealth?.device || "Unavailable"}</dd>

                <dt className="text-[var(--text-2)]">Model Checkpoint</dt>
                <dd className="m-0 font-mono truncate" title={status?.model_checkpoint || ""}>
                  {status?.model_checkpoint || "None configured"}
                </dd>

                <dt className="text-[var(--text-2)]">
                  Checkpoint SHA-256{" "}
                  <InfoHint text="Verifies that local model weights match their expected cryptographic hash." />
                </dt>
                <dd className="m-0">
                  <StatusBadge
                    label={status?.checkpoint_sha256_verified ? "VERIFIED" : "UNVERIFIED / N/A"}
                    tone={status?.checkpoint_sha256_verified ? "ok" : "muted"}
                  />
                </dd>

                <dt className="text-[var(--text-2)]">
                  SRM Call Latency <InfoHint text="Per-call SRM execution time is not separately metered from end-to-end verification." />
                </dt>
                <dd className="m-0 font-mono text-[var(--text-3)]">— (Not separately metered)</dd>
              </dl>

              {backendHealth?.detail && (
                <div className="mt-4 rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[13px]">
                  {backendHealth.detail}
                </div>
              )}
            </Card>
          )}

          {activeTab === "raw" && (
            <CollapsibleSection title="Show raw JSON" defaultOpen={false}>
              <JsonViewer
                data={{ srm_health: srmHealth, runtime_status: status }}
                title="Raw SRM & Runtime Status Diagnostics"
                maxHeightClass="max-h-72"
              />
            </CollapsibleSection>
          )}
        </div>
      )}
    </div>
  );
};
