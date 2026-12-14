import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Clock,
  FlaskConical,
  ShieldAlert,
  ShieldOff,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Button,
  Card,
  ChartContainer,
  ClampText,
  DataTable,
  DecisionBadge,
  EmptyState,
  InfoHint,
  JsonViewer,
  MetricCard,
  PageHeader,
  PageSkeleton,
  StatusBadge,
  Tabs,
} from "../components";
import { useAppContext } from "../app/AppContext";
import { PipelineVisualizer } from "../features/PipelineVisualizer";
import type { AuditRecordView } from "../types/api";
import {
  formatDurationSeconds,
  formatNumber,
  formatPercentileMetric,
  formatTimestamp,
  truncateHash,
} from "../utils/formatters";

export const OverviewPage: React.FC = () => {
  const {
    connectionState,
    isRefreshing,
    demoMode,
    setDemoMode,
    health,
    status,
    monitoring,
    auditRecent,
  } = useAppContext();

  const [activeTab, setActiveTab] = useState("summary");
  const isInitialLoading = connectionState === "checking" && !health && !monitoring;

  const totalReq = monitoring ? monitoring.total_requests : health?.total_requests;
  const blockedReq = monitoring?.blocked_requests;
  const abstainedReq = monitoring?.abstained_requests;
  const verifiedClaims = monitoring
    ? (monitoring.g3_verdicts?.SUPPORTED ?? 0) + (monitoring.g3_verdicts?.PARTIALLY_SUPPORTED ?? 0)
    : undefined;
  const corpusDocs = health?.corpus_documents;
  const p50Latency = formatPercentileMetric(monitoring, "latency_p50_ms");

  const stageActivityData = monitoring
    ? [
        {
          stage: "G1 Input",
          allow: monitoring.g1_decisions?.ALLOW ?? 0,
          flagged: monitoring.g1_decisions?.FLAG ?? 0,
          blocked: monitoring.g1_decisions?.BLOCK ?? 0,
        },
        {
          stage: "G2 Passages",
          allow: monitoring.g2_decisions?.CLEAN ?? 0,
          flagged: monitoring.g2_decisions?.UNCERTAIN ?? 0,
          blocked: monitoring.g2_decisions?.POISONED ?? 0,
        },
        {
          stage: "G3 Claims",
          allow: monitoring.g3_verdicts?.SUPPORTED ?? 0,
          flagged:
            (monitoring.g3_verdicts?.INSUFFICIENT_EVIDENCE ?? 0) +
            (monitoring.g3_verdicts?.PARTIALLY_SUPPORTED ?? 0),
          blocked: monitoring.g3_verdicts?.CONTRADICTED ?? 0,
        },
      ]
    : [];

  const totalStageEvents = stageActivityData.reduce(
    (acc, d) => acc + d.allow + d.flagged + d.blocked,
    0
  );

  const decisionDistributionData = monitoring
    ? [
        { name: "Allow", value: monitoring.g1_decisions?.ALLOW ?? 0, color: "var(--chart-2)" },
        { name: "Flag", value: monitoring.g1_decisions?.FLAG ?? 0, color: "var(--chart-4)" },
        { name: "Block", value: monitoring.blocked_requests ?? 0, color: "var(--chart-danger)" },
        { name: "Held back", value: monitoring.abstained_requests ?? 0, color: "var(--chart-3)" },
      ].filter((d) => d.value > 0)
    : [];

  const latencyDistributionData =
    monitoring && monitoring.percentiles_available
      ? [
          { metric: "P50", ms: Number(monitoring.latency_p50_ms ?? 0) },
          { metric: "P95", ms: Number(monitoring.latency_p95_ms ?? 0) },
          { metric: "P99", ms: Number(monitoring.latency_p99_ms ?? 0) },
        ]
      : [];

  const securityEvents = (auditRecent?.items || []).filter((item) =>
    ["BLOCK", "FLAG", "CONTRADICTED", "POISONED", "ABSTAINED"].some((k) =>
      item.decision.toUpperCase().includes(k)
    )
  );

  const auditColumns = [
    {
      key: "seq",
      header: "Event",
      render: (r: AuditRecordView) => <span className="font-mono text-[12px]">#{r.seq}</span>,
    },
    {
      key: "component",
      header: "Stage",
      render: (r: AuditRecordView) => (
        <span className="font-mono text-[12px] text-[var(--text-2)]">{r.component}</span>
      ),
    },
    {
      key: "decision",
      header: "Result",
      render: (r: AuditRecordView) => <DecisionBadge label={r.decision} />,
    },
    {
      key: "hash",
      header: "Record Hash",
      render: (r: AuditRecordView) => (
        <span className="font-mono text-[12px] text-[var(--text-3)]">
          {truncateHash(r.entry_hash, 12)}
        </span>
      ),
    },
    {
      key: "time",
      header: "Time",
      render: (r: AuditRecordView) => (
        <span className="text-[12px] text-[var(--text-2)]">{formatTimestamp(r.timestamp)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Security Overview"
        subtitle="See live requests, blocked threats, and pipeline health in one place."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!demoMode && connectionState === "offline" && (
              <Button variant="secondary" size="sm" onClick={() => setDemoMode(true)}>
                Preview Sample Data
              </Button>
            )}
            <Link to="/playground">
              <Button
                variant="primary"
                size="sm"
                icon={<FlaskConical className="w-3.5 h-3.5" strokeWidth={1.75} />}
              >
                Test in Playground
              </Button>
            </Link>
          </div>
        }
      />

      {/* Max 4 Stat Cards */}
      {isInitialLoading ? (
        <PageSkeleton />
      ) : (
        <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Requests Checked"
          value={totalReq !== undefined ? formatNumber(totalReq) : "Unavailable"}
          subtitle={
            verifiedClaims !== undefined
              ? `${formatNumber(verifiedClaims)} verified claims`
              : "Awaiting live traffic"
          }
          icon={<Activity className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Blocked"
          value={blockedReq !== undefined ? formatNumber(blockedReq) : "Unavailable"}
          subtitle="Stopped by G1 or contradicted"
          icon={<ShieldAlert className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Held Back (Abstained)"
          value={abstainedReq !== undefined ? formatNumber(abstainedReq) : "Unavailable"}
          subtitle="Not enough trusted evidence"
          icon={<ShieldOff className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Median Speed (P50)"
          value={p50Latency}
          subtitle={
            corpusDocs !== undefined
              ? `${formatNumber(corpusDocs)} corpus docs indexed`
              : "No data yet"
          }
          icon={<Clock className="w-4 h-4" strokeWidth={1.75} />}
        />
      </div>

      {/* Three-Stage Defense Pipeline */}
      <PipelineVisualizer health={health} status={status} />

      {/* Secondary Views Behind Tabs */}
      <div className="space-y-4">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "summary", label: "Summary" },
            { id: "details", label: "Details", badge: securityEvents.length || undefined },
            { id: "raw", label: "Raw JSON" },
          ]}
        />

        {activeTab === "summary" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartContainer
              title="Checks by Security Stage"
              subtitle="Allowed, flagged, and blocked decisions across G1, G2, and G3."
              footer={
                monitoring
                  ? `Live uptime: ${formatDurationSeconds(monitoring.uptime_seconds)} · Verified claims: ${
                      verifiedClaims !== undefined ? formatNumber(verifiedClaims) : "—"
                    }`
                  : "No data yet — connect to backend or enable Preview Sample Data"
              }
            >
              {!monitoring || totalStageEvents === 0 ? (
                <EmptyState
                  title={monitoring ? "No Checks Recorded Yet" : "Traffic Data Unavailable"}
                  description={
                    monitoring
                      ? "Run a verification in the Security Playground to see activity by stage."
                      : "Connect to the backend API or enable Preview Sample Data."
                  }
                  className="h-full"
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stageActivityData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="stage" tick={{ fontSize: 12, fill: "var(--chart-axis)" }} />
                    <YAxis tick={{ fontSize: 12, fill: "var(--chart-axis)" }} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: 6,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="allow" name="Allowed / Kept / Supported" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="flagged" name="Flagged / Uncertain" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="blocked" name="Blocked / Removed / Contradicted" fill="var(--chart-danger)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartContainer>

            <ChartContainer
              title="Decision Breakdown"
              subtitle="Share of allowed, flagged, blocked, and held-back outcomes."
              footer={
                monitoring
                  ? `Corpus documents: ${corpusDocs !== undefined ? formatNumber(corpusDocs) : "—"} · Error rate: ${(monitoring.error_rate * 100).toFixed(2)}%`
                  : "No data yet"
              }
            >
              {!monitoring || decisionDistributionData.length === 0 ? (
                <EmptyState
                  title={monitoring ? "No Decisions Yet" : "Breakdown Unavailable"}
                  description="Decision counts appear after requests are processed."
                  className="h-full"
                />
              ) : (
                <div className="h-full flex flex-col justify-between">
                  <div className="flex-1 min-h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={decisionDistributionData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={48}
                          outerRadius={74}
                          paddingAngle={2}
                        >
                          {decisionDistributionData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: "var(--surface)",
                            borderColor: "var(--border)",
                            borderRadius: 6,
                            fontSize: 12,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    {decisionDistributionData.map((d) => (
                      <div key={d.name} className="flex items-center gap-1.5 text-[12px]">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                        <span className="text-[var(--text-2)]">{d.name}:</span>
                        <span className="font-mono font-semibold text-[var(--text)]">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ChartContainer>
          </div>
        )}

        {activeTab === "details" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card
                title="System Health & Corpus"
                subtitle="Live readiness from backend services."
                refreshing={isRefreshing}
                actions={
                  <Link to="/srm" className="text-[12px] font-medium text-[var(--accent)] hover:underline">
                    Inspect Reasoning Engine
                  </Link>
                }
              >
                {!health ? (
                  <EmptyState
                    title="System Health Unavailable"
                    description="Connect to the backend API to check component readiness."
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {Object.entries(health.components || {}).map(([key, val]) => (
                        <div
                          key={key}
                          className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-2.5 flex flex-col gap-1.5"
                        >
                          <span className="text-[12px] font-mono text-[var(--text-2)]">{key}</span>
                          <div>
                            <StatusBadge label={val} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-[6px] border border-[var(--border)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--text-2)]">
                      <span>
                        Corpus: <strong className="font-mono text-[var(--text)]">{formatNumber(corpusDocs ?? 0)} docs</strong>
                      </span>
                      <span>
                        Verified claims:{" "}
                        <strong className="font-mono text-[var(--text)]">
                          {verifiedClaims !== undefined ? formatNumber(verifiedClaims) : "—"}
                        </strong>
                      </span>
                      <span>
                        Calibration{" "}
                        <InfoHint text="Probability calibration adjusts raw model scores using verified validation curves." />
                        :{" "}
                        <strong className="font-mono text-[var(--text)]">
                          {health.calibration_active ? `ACTIVE (${health.calibration_version})` : "INACTIVE"}
                        </strong>
                      </span>
                      <span>
                        Memory:{" "}
                        <strong className="font-mono text-[var(--text)]">
                          {health.peak_rss_mib ? `${health.peak_rss_mib} MiB` : "—"}
                        </strong>
                      </span>
                    </div>
                  </div>
                )}
              </Card>

              <ChartContainer
                title="Speed Percentiles (P50 / P95 / P99)"
                subtitle="Response time distribution across recent requests."
                heightClass="h-56"
                footer={
                  monitoring
                    ? `Samples: ${monitoring.latency_sample_count} (minimum required: ${monitoring.min_percentile_samples})`
                    : "Latency samples unavailable"
                }
              >
                {!monitoring || !monitoring.percentiles_available ? (
                  <EmptyState
                    title="Latency Percentiles Unavailable"
                    description={
                      monitoring
                        ? `Collected ${monitoring.latency_sample_count} of ${monitoring.min_percentile_samples} minimum checks.`
                        : "Connect to backend telemetry to inspect latency distribution."
                    }
                    className="h-full"
                  />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={latencyDistributionData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                      <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "var(--chart-axis)" }} />
                      <YAxis unit=" ms" tick={{ fontSize: 12, fill: "var(--chart-axis)" }} />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--border)",
                          borderRadius: 6,
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="ms" name="Latency (ms)" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </ChartContainer>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <Card
                title="Recent Security Alerts"
                subtitle="Latest blocked, flagged, removed, or contradicted items."
                refreshing={isRefreshing}
                actions={
                  <Link to="/playground" className="text-[12px] font-medium text-[var(--accent)] hover:underline">
                    Test Threat Cases
                  </Link>
                }
              >
                {!auditRecent ? (
                  <EmptyState
                    title="Security Alerts Unavailable"
                    description="Connect to the backend API to view recent security alerts."
                  />
                ) : securityEvents.length === 0 ? (
                  <EmptyState
                    title="No Security Escalations"
                    description="Recent checks had no blocks, flags, or contradictions."
                  />
                ) : (
                  <div className="space-y-2">
                    {securityEvents.slice(0, 6).map((ev) => (
                      <div
                        key={`${ev.seq}-${ev.request_id}`}
                        className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <DecisionBadge label={ev.decision} />
                            <span className="text-[12px] font-mono text-[var(--text-2)]">{ev.component}</span>
                            <span className="text-[12px] font-mono text-[var(--text-3)]">req:{ev.request_id}</span>
                          </div>
                          <ClampText text={ev.explanation || ev.outcome} lines={3} />
                        </div>
                        <span className="text-[12px] text-[var(--text-3)] shrink-0">
                          {formatTimestamp(ev.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card
                title="Recent Audit Records"
                subtitle="Latest tamper-evident log entries."
                refreshing={isRefreshing}
                actions={
                  <div className="flex items-center gap-2">
                    {auditRecent && (
                      <StatusBadge
                        label={auditRecent.chain_valid ? "Chain Valid" : "Chain Broken"}
                        tone={auditRecent.chain_valid ? "ok" : "danger"}
                      />
                    )}
                    <Link to="/audit" className="text-[12px] font-medium text-[var(--accent)] hover:underline">
                      View All
                    </Link>
                  </div>
                }
              >
                {!auditRecent ? (
                  <EmptyState
                    title="Audit Records Unavailable"
                    description="Connect to the backend API to load recent audit records."
                  />
                ) : (
                  <DataTable
                    compact
                    columns={auditColumns}
                    data={auditRecent.items.slice(0, 10)}
                    rowKey={(r) => `${r.seq}-${r.entry_hash}`}
                    emptyState={
                      <EmptyState
                        title="No Audit Records Yet"
                        description="Verification and security decisions will appear here."
                      />
                    }
                  />
                )}
              </Card>
            </div>
          </div>
        )}

        {activeTab === "raw" && (
          <JsonViewer
            data={{ health, status, monitoring, recent_audit_count: auditRecent?.items.length ?? 0 }}
            title="Live Overview Telemetry Snapshot"
            maxHeightClass="max-h-[420px]"
          />
        )}
      </div>
        </>
      )}
    </div>
  );
};
