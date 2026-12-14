import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Lock, RotateCcw, Save, Settings2, XCircle } from "lucide-react";
import {
  Button,
  Card,
  CollapsibleSection,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  Input,
  JsonViewer,
  PageHeader,
  PageSkeleton,
  Select,
  StatusBadge,
  Tabs,
} from "../components";
import { useAppContext } from "../app/AppContext";
import type { ConfigDiffEntry, ConfigFieldMeta, ConfigSnapshotResponse } from "../types/api";

type ConfigGroupId =
  | "g1"
  | "g2"
  | "g3"
  | "retrieval"
  | "firewall"
  | "srm"
  | "monitoring";

const CONFIG_GROUPS: Array<{
  id: ConfigGroupId;
  label: string;
  sectionKeys: string[];
  description: string;
}> = [
  {
    id: "g1",
    label: "G1 Input",
    sectionKeys: ["guardrails"],
    description: "Pre-retrieval input guardrail thresholds and controlled paraphrasing.",
  },
  {
    id: "g2",
    label: "G2 Passages",
    sectionKeys: ["msd"],
    description: "Multi-Signal Detector (F1–F6) weights and trust thresholds.",
  },
  {
    id: "g3",
    label: "G3 Claims",
    sectionKeys: ["verification"],
    description: "Evidence-grounded claim verification and bounded re-answer parameters.",
  },
  {
    id: "retrieval",
    label: "Retrieval",
    sectionKeys: ["retrieval"],
    description: "Top-K retrieval settings and Cr = 0.50 removal cap ratio.",
  },
  {
    id: "firewall",
    label: "Firewall",
    sectionKeys: ["generation"],
    description: "Generator-boundary isolation and fail-closed empty-context limits.",
  },
  {
    id: "srm",
    label: "SRM",
    sectionKeys: ["srm"],
    description: "Small Reasoning Model backend, timeout limits, and fallback settings.",
  },
  {
    id: "monitoring",
    label: "Monitoring",
    sectionKeys: ["monitoring", "logging", "serving"],
    description: "Runtime telemetry, logging, and server options.",
  },
];

function sanitizeConfigObject(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(sanitizeConfigObject);
  if (obj && typeof obj === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (/(api_key|token|secret|password|credential)/i.test(k)) continue;
      out[k] = sanitizeConfigObject(v);
    }
    return out;
  }
  return obj;
}

export const ConfigurationPage: React.FC = () => {
  const { api, connectionState, demoMode, pushToast, refreshTelemetry } = useAppContext();

  const [snapshot, setSnapshot] = useState<ConfigSnapshotResponse | null>(null);
  const [drafts, setDrafts] = useState<Record<string, unknown>>({});
  const [activeGroup, setActiveGroup] = useState<ConfigGroupId>("g1");
  const [activeTab, setActiveTab] = useState("summary");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationFeedback, setValidationFeedback] = useState<string[] | null>(null);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    mode: "apply" | "restore";
    message: string;
    diffs: ConfigDiffEntry[];
    changes: Record<string, unknown>;
  } | null>(null);
  const [applying, setApplying] = useState(false);

  const backendDisabled = !demoMode && connectionState === "offline";

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError(null);
    setValidationFeedback(null);
    try {
      const snap = await api.getConfig();
      setSnapshot(snap);
      const initial: Record<string, unknown> = {};
      for (const f of snap.editable_fields) {
        initial[f.key] = f.current_value;
      }
      setDrafts(initial);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load configuration");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const currentGroup = CONFIG_GROUPS.find((g) => g.id === activeGroup) || CONFIG_GROUPS[0];

  const editableInGroup = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.editable_fields.filter((f) => currentGroup.sectionKeys.includes(f.section));
  }, [currentGroup, snapshot]);

  const effectiveInGroup = useMemo(() => {
    if (!snapshot) return {};
    const out: Record<string, Record<string, unknown>> = {};
    for (const key of currentGroup.sectionKeys) {
      const sectionVal = snapshot.effective_config?.[key];
      if (sectionVal && typeof sectionVal === "object") {
        out[key] = sanitizeConfigObject(sectionVal) as Record<string, unknown>;
      }
    }
    return out;
  }, [currentGroup, snapshot]);

  const dirtyChanges = useMemo(() => {
    if (!snapshot) return {};
    const changed: Record<string, unknown> = {};
    for (const f of snapshot.editable_fields) {
      const next = drafts[f.key];
      if (JSON.stringify(next) !== JSON.stringify(f.current_value)) {
        changed[f.key] = next;
      }
    }
    return changed;
  }, [drafts, snapshot]);

  const dirtyCount = Object.keys(dirtyChanges).length;

  const handleCancelEdits = () => {
    if (!snapshot) return;
    const reset: Record<string, unknown> = {};
    for (const f of snapshot.editable_fields) {
      reset[f.key] = f.current_value;
    }
    setDrafts(reset);
    setValidationFeedback(null);
    pushToast("Discarded unsaved edits", { tone: "info" });
  };

  const handleValidateAndConfirm = async () => {
    if (!dirtyCount) {
      pushToast("No configuration values modified", { tone: "warn" });
      return;
    }
    setValidationFeedback(null);
    try {
      const val = await api.validateConfig(dirtyChanges);
      if (!val.valid) {
        setValidationFeedback(val.errors);
        return;
      }
      setConfirmState({
        open: true,
        mode: "apply",
        message: val.restart_required
          ? "Some changes require a backend restart to take full effect. Confirm applying updates?"
          : "Confirm applying these validated runtime configuration updates?",
        diffs: val.diffs,
        changes: dirtyChanges,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Configuration validation failed";
      setValidationFeedback([msg]);
      pushToast("Validation rejected", { description: msg, tone: "danger" });
    }
  };

  const handleRestorePreview = async () => {
    try {
      const preview = await api.restoreConfig(false, "aegisrag_operator");
      setConfirmState({
        open: true,
        mode: "restore",
        message: "Restore all editable runtime configuration parameters to baseline defaults?",
        diffs: preview.diffs,
        changes: {},
      });
    } catch (err) {
      pushToast("Restore preview failed", {
        description: err instanceof Error ? err.message : "Error previewing restore",
        tone: "danger",
      });
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmState) return;
    setApplying(true);
    try {
      if (confirmState.mode === "apply") {
        const res = await api.applyConfig(confirmState.changes, true, "aegisrag_operator");
        pushToast("Configuration saved", {
          description: `Backup saved: ${res.backup_path || "ok"}`,
          tone: "ok",
        });
      } else {
        const res = await api.restoreConfig(true, "aegisrag_operator");
        pushToast("Configuration restored to defaults", {
          description: `Backup saved: ${res.backup_path || "ok"}`,
          tone: "ok",
        });
      }
      setConfirmState(null);
      await loadConfig();
      await refreshTelemetry();
    } catch (err) {
      pushToast("Configuration update failed", {
        description: err instanceof Error ? err.message : "Update failed",
        tone: "danger",
      });
    } finally {
      setApplying(false);
    }
  };

  const renderFieldInput = (field: ConfigFieldMeta) => {
    const val = drafts[field.key];
    if (field.key === "guardrails.paraphrase_backend") {
      return (
        <Select
          value={String(val ?? "disabled")}
          onChange={(e) => setDrafts((d) => ({ ...d, [field.key]: e.target.value }))}
          options={[
            { label: "disabled", value: "disabled" },
            { label: "deterministic", value: "deterministic" },
          ]}
        />
      );
    }
    if (field.key === "srm.backend") {
      return (
        <Select
          value={String(val ?? "disabled")}
          onChange={(e) => setDrafts((d) => ({ ...d, [field.key]: e.target.value }))}
          options={[
            { label: "disabled", value: "disabled" },
            { label: "hf_local", value: "hf_local" },
          ]}
        />
      );
    }
    if (field.value_type === "bool" || typeof field.current_value === "boolean") {
      return (
        <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(val)}
            onChange={(e) => setDrafts((d) => ({ ...d, [field.key]: e.target.checked }))}
          />
          <span className="font-mono">{Boolean(val) ? "true" : "false"}</span>
        </label>
      );
    }
    if (field.value_type === "int" || field.value_type === "float" || typeof field.current_value === "number") {
      return (
        <Input
          type="number"
          step={field.value_type === "float" ? "0.1" : "1"}
          value={val === undefined || val === null ? "" : String(val)}
          onChange={(e) => {
            const parsed =
              field.value_type === "int" ? parseInt(e.target.value, 10) : parseFloat(e.target.value);
            setDrafts((d) => ({ ...d, [field.key]: Number.isNaN(parsed) ? e.target.value : parsed }));
          }}
        />
      );
    }
    return (
      <Input
        type="text"
        value={val === undefined || val === null ? "" : String(val)}
        onChange={(e) => setDrafts((d) => ({ ...d, [field.key]: e.target.value }))}
      />
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Configuration Management"
        subtitle="Adjust supported runtime settings safely with validation before changes take effect."
        actions={
          snapshot && (
            <div className="flex flex-wrap items-center gap-2">
              {dirtyCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancelEdits}
                  icon={<XCircle className="w-3.5 h-3.5" />}
                >
                  Discard ({dirtyCount})
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                disabled={backendDisabled}
                onClick={() => void handleRestorePreview()}
                icon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Restore Defaults
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={applying}
                loadingText="Applying…"
                disabled={dirtyCount === 0 || backendDisabled}
                onClick={() => void handleValidateAndConfirm()}
                icon={<Save className="w-3.5 h-3.5" />}
              >
                Validate &amp; Apply
              </Button>
            </div>
          )
        }
      />

      {error && <ErrorState title="Configuration Unavailable" message={error} onRetry={() => void loadConfig()} />}

      {validationFeedback && validationFeedback.length > 0 && (
        <ErrorState title="Validation Rejected" message={validationFeedback.join(" • ")} />
      )}

      {loading && !snapshot ? (
        <PageSkeleton />
      ) : !snapshot ? (
        <EmptyState
          title="Configuration Unavailable"
          description="Connect to the backend API to view and update runtime settings."
          icon={<Settings2 className="w-4 h-4" strokeWidth={1.75} />}
          action={
            <Button variant="secondary" size="sm" onClick={() => void loadConfig()}>
              Retry Connection
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: "summary", label: "Settings" },
              {
                id: "details",
                label: "Locked Rules",
                badge: snapshot.immutable_security_invariants.length,
              },
              { id: "raw", label: "Raw JSON" },
            ]}
          />

          {activeTab === "summary" && (
            <div className="space-y-4">
              <Tabs
                activeTab={activeGroup}
                onChange={(id) => setActiveGroup(id as ConfigGroupId)}
                tabs={CONFIG_GROUPS.map((g) => ({
                  id: g.id,
                  label: g.label,
                  badge:
                    snapshot.editable_fields.filter((f) => g.sectionKeys.includes(f.section)).length ||
                    undefined,
                }))}
              />

              <Card
                title={currentGroup.label}
                subtitle={currentGroup.description}
                refreshing={loading}
                actions={<StatusBadge label={`Backups: ${snapshot.backup_count}`} tone="info" dot={false} />}
              >
                {editableInGroup.length === 0 ? (
                  <EmptyState
                    title="No Editable Fields in This Group"
                    description="These runtime parameters are read-only from startup environment settings. Inspect them in Raw JSON."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {editableInGroup.map((field) => {
                      const isDirty =
                        JSON.stringify(drafts[field.key]) !== JSON.stringify(field.current_value);
                      return (
                        <div
                          key={field.key}
                          className="rounded-[6px] border p-3.5 space-y-2.5 bg-[var(--surface-2)]"
                          style={{
                            borderColor: isDirty ? "var(--accent)" : "var(--border)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-[13px] font-mono font-semibold text-[var(--text)]">
                                {field.key}
                              </div>
                              <p className="text-[12px] m-0 mt-0.5 text-[var(--text-2)]">
                                {field.description}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {isDirty && <StatusBadge label="Modified" tone="info" dot={false} />}
                              {field.restart_required && (
                                <StatusBadge label="Restart Req" tone="warn" dot={false} />
                              )}
                            </div>
                          </div>
                          {renderFieldInput(field)}
                          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-3)]">
                            <span>Current: {JSON.stringify(field.current_value)}</span>
                            <span>Default: {JSON.stringify(field.default_value)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}

          {activeTab === "details" && (
            <Card
              title="Locked Security Rules (Non-Editable)"
              subtitle="Enforced server-side and cannot be weakened via UI or API."
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {snapshot.immutable_security_invariants.map((inv) => (
                  <div
                    key={inv}
                    className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 flex items-center gap-2 text-[12px] font-mono text-[var(--text)]"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
                    <span className="truncate" title={inv}>
                      {inv}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === "raw" && (
            <CollapsibleSection title="Show effective configuration JSON (secrets redacted)" defaultOpen={false}>
              {Object.keys(effectiveInGroup).length === 0 ? (
                <EmptyState
                  title="No Effective Keys in Selected Group"
                  description="Select another group in Settings or inspect the full snapshot."
                />
              ) : (
                <JsonViewer
                  data={effectiveInGroup}
                  title={`${currentGroup.label} Effective Snapshot`}
                  maxHeightClass="max-h-72"
                />
              )}
            </CollapsibleSection>
          )}
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(confirmState?.open)}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => void handleConfirmExecute()}
        title={confirmState?.mode === "restore" ? "Confirm Baseline Restore" : "Confirm Configuration Update"}
        message={confirmState?.message || ""}
        loading={applying}
        details={
          confirmState && (
            <JsonViewer data={confirmState.diffs} title="Diff Preview" maxHeightClass="max-h-56" />
          )
        }
      />
    </div>
  );
};
