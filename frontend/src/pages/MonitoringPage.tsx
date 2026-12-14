import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Clock, Gauge, ShieldAlert } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  ChartContainer,
  CollapsibleSection,
  EmptyState,
  Input,
  JsonViewer,
  MetricCard,
  PageHeader,
  PageSkeleton,
  StatusBadge,
  Tabs,
} from "../components";
import { useAppContext } from "../app/AppContext";
import { DEMO_AUDIT_LOGS } from "../services/demoFixtures";
import type { AuditRecordView } from "../types/api";
import { formatDurationSeconds, formatPercentileMetric } from "../utils/formatters";

type TimeWindow = "15m" | "1h" | "24h" | "7d" | "custom";

function computeSinceIso(window: TimeWindow, customStart: string): string | undefined {
  const now = Date.now();
  if (window === "15m") return new Date(now - 15 * 60_000).toISOString();
  if (window === "1h") return new Date(now - 60 * 60_000).toISOString();
  if (window === "24h") return new Date(now - 24 * 3600_000).toISOString();
  if (window === "7d") return new Date(now - 7 * 24 * 3600_000).toISOString();
  if (window === "custom" && customStart) return new Date(customStart).toISOString();
  return undefined;
}

function extractLatencyMs(explanation: string): number | null {
  const m = explanation.match(/(\d+(?:\.\d+)?)\s*ms/i);
  return m ? parseFloat(m[1]) : null;
}

export const MonitoringPage: React.FC = () => {
  const { api, monitoring, health, demoMode, connectionState, isRefreshing } = useAppContext();

  const [timeWindow, setTimeWindow] = useState<TimeWindow>(() => {
    try {
      const saved = globalThis.localStorage?.getItem("aegisrag_monitoring_window");
      if (saved === "15m" || saved === "1h" || saved === "24h" || saved === "7d" || saved === "custom") {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return "24h";
  });

  useEffect(() => {
    try {
      globalThis.localStorage?.setItem("aegisrag_monitoring_window", timeWindow);
    } catch {
      // ignore storage errors
    }
  }, [timeWindow]);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [windowLogs, setWindowLogs] = useState<AuditRecordView[]>([]);
  const [activeTab, setActiveTab] = useState("summary");

  const loadWindowAudit = useCallback(async () => {
    if (demoMode) {
      setWindowLogs(DEMO_AUDIT_LOGS.items);
      return;
    }
    try {
      const since = computeSinceIso(timeWindow, customStart);
      const until =
        timeWindow === "custom" && customEnd ? new Date(customEnd).toISOString() : undefined;
      const res = await api.getAuditLogs({ page: 1, pageSize: 100 });
      const filtered = res.items.filter((item) => {
        const ts = new Date(item.timestamp).getTime();
        if (Number.isNaN(ts)) return true;
        if (since && ts < new Date(since).getTime()) return false;
        if (until && ts > new Date(until).getTime()) return false;
        return true;
      });
      setWindowLogs(filtered);
    } catch {
      setWindowLogs([]);
    }
  }, [api, customEnd, customStart, demoMode, timeWindow]);

  useEffect(() => {
    void loadWindowAudit();
  }, [loadWindowAudit]);

  const timeSeries = useMemo(() => {
    if (!windowLogs.length) return [];
    const buckets = new Map<
      string,
      { time: string; requests: number; errors: number; latencies: number[] }
    >();
    const ordered = [...windowLogs].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    for (const item of ordered) {
      const d = new Date(item.timestamp);
      const label = Number.isNaN(d.getTime())
        ? item.timestamp.slice(11, 16)
        : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const bucket = buckets.get(label) || { time: label, requests: 0, errors: 0, latencies: [] };
      bucket.requests += 1;
      if (item.decision.toUpperCase().includes("ERROR") || item.decision.toUpperCase().includes("FAIL")) {
        bucket.errors += 1;
      }
      const lat = extractLatencyMs(item.explanation || "");
      if (lat !== null) bucket.latencies.push(lat);
      buckets.set(label, bucket);
    }
    return Array.from(buckets.values()).map((b) => ({
      time: b.time,
      requests: b.requests,
      errorRatePct: b.requests ? Number(((b.errors / b.requests) * 100).toFixed(1)) : 0,
      latencyMs: b.latencies.length
        ? Number((b.latencies.reduce((s, x) => s + x, 0) / b.latencies.length).toFixed(2))
        : null,
    }));
  }, [windowLogs]);

  const latencySeries = useMemo(
    () => timeSeries.filter((p) => p.latencyMs !== null),
    [timeSeries]
  );

  const decisionDist = useMemo(() => {
    if (!monitoring) return [];
    return [
      { name: "ALLOW", value: monitoring.g1_decisions?.ALLOW ?? 0, color: "var(--chart-2)" },
      { name: "FLAG", value: monitoring.g1_decisions?.FLAG ?? 0, color: "var(--chart-4)" },
      { name: "BLOCK", value: monitoring.blocked_requests ?? 0, color: "var(--chart-danger)" },
      { name: "ABSTAIN", value: monitoring.abstained_requests ?? 0, color: "var(--chart-3)" },
    ].filter((d) => d.value > 0);
  }, [monitoring]);

  const g1Data = monitoring
    ? Object.entries(monitoring.g1_decisions || {}).map(([name, count]) => ({ name, count }))
    : [];
  const g2Data = monitoring
    ? Object.entries(monitoring.g2_decisions || {}).map(([name, count]) => ({ name, count }))
    : [];
  const g3Data = monitoring
    ? Object.entries(monitoring.g3_verdicts || {}).map(([name, count]) => ({ name, count }))
    : [];

  const avgWindowLatency = latencySeries.length
    ? `${(latencySeries.reduce((s, p) => s + (p.latencyMs || 0), 0) / latencySeries.length).toFixed(2)} ms`
    : "Unavailable";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Monitoring & Observability"
        subtitle="Watch live request volume, speed, and block decisions over time."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              activeTab={timeWindow}
              onChange={(id) => setTimeWindow(id as TimeWindow)}
              tabs={[
                { id: "15m", label: "15m" },
                { id: "1h", label: "1h" },
                { id: "24h", label: "24h" },
                { id: "7d", label: "7d" },
                { id: "custom", label: "Custom" },
              ]}
            />
            {monitoring && (
              <StatusBadge
                label={`Uptime ${formatDurationSeconds(monitoring.uptime_seconds)}`}
                tone="info"
              />
            )}
          </div>
        }
      />

      {timeWindow === "custom" && (
        <Card title="Custom Time Range">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="From"
              type="datetime-local"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
            />
            <Input
              label="To"
              type="datetime-local"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
            />
          </div>
        </Card>
      )}

      {/* Max 4 Primary Stat Cards */}
      {connectionState === "checking" && !monitoring ? (
        <PageSkeleton />
      ) : (
        <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Requests / Sec"
          value={monitoring ? `${monitoring.throughput_qps.toFixed(2)} QPS` : "Unavailable"}
          subtitle={monitoring ? `Total checked: ${monitoring.total_requests}` : "Awaiting live traffic"}
          icon={<Gauge className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Median Speed (P50)"
          value={formatPercentileMetric(monitoring, "latency_p50_ms")}
          subtitle={`Mean: ${avgWindowLatency}`}
          icon={<Clock className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Blocked Requests"
          value={monitoring ? monitoring.blocked_requests : "Unavailable"}
          subtitle={monitoring ? `Held back: ${monitoring.abstained_requests}` : "Stopped before release"}
          icon={<ShieldAlert className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Error Rate"
          value={monitoring ? `${(monitoring.error_rate * 100).toFixed(2)}%` : "Unavailable"}
          subtitle={monitoring ? `Errors: ${monitoring.error_requests} · Timeouts: ${monitoring.timeout_requests}` : "Live failure rate"}
          icon={<Activity className="w-4 h-4" strokeWidth={1.75} />}
        />
      </div>

      {/* Tabs: Summary (Traffic & Speed) | Details (Breakdowns & Health) | Raw JSON */}
      <div className="space-y-4">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "summary", label: "Summary" },
            { id: "details", label: "Details" },
            { id: "raw", label: "Raw JSON" },
          ]}
        />

        {activeTab === "summary" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartContainer
              title="1. Request Throughput Over Time"
              subtitle={`Window: ${timeWindow}`}
              heightClass="h-56"
            >
              {timeSeries.length === 0 ? (
                <EmptyState title="No Throughput Events" description="No requests seen in this time window." className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeSeries} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="requests" name="Requests" stroke="var(--chart-2)" fill="var(--accent-soft)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </ChartContainer>

            <ChartContainer
              title="2. Response Speed Over Time"
              subtitle="Event processing latency (ms)"
              heightClass="h-56"
            >
              {latencySeries.length === 0 ? (
                <EmptyState title="No Latency Samples" description="Run requests in the Playground to measure speed." className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={latencySeries} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <YAxis unit=" ms" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Line type="monotone" dataKey="latencyMs" name="Latency (ms)" stroke="var(--chart-3)" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ChartContainer>

            <ChartContainer title="3. Security Decision Breakdown" heightClass="h-56">
              {decisionDist.length === 0 ? (
                <EmptyState title="No Decisions Yet" description="Waiting for live request outcomes." className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={decisionDist} dataKey="value" nameKey="name" innerRadius={42} outerRadius={68} paddingAngle={2}>
                      {decisionDist.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartContainer>

            <ChartContainer title="4. Error Rate Over Time" subtitle="Failed requests (%)" heightClass="h-56">
              {timeSeries.length === 0 ? (
                <EmptyState title="No Error Data" description="No error events recorded in selected window." className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeSeries} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <YAxis unit="%" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Line type="monotone" dataKey="errorRatePct" name="Error Rate (%)" stroke="var(--chart-danger)" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ChartContainer>
          </div>
        )}

        {activeTab === "details" && (
          <div className="space-y-4">
            {/* Latency Percentiles + Totals (4 Cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard label="Average Latency" value={avgWindowLatency} subtitle="Window event mean" />
              <MetricCard label="P50 Latency" value={formatPercentileMetric(monitoring, "latency_p50_ms")} subtitle="50th percentile" />
              <MetricCard label="P95 Latency" value={formatPercentileMetric(monitoring, "latency_p95_ms")} subtitle="95th percentile" />
              <MetricCard label="P99 Latency" value={formatPercentileMetric(monitoring, "latency_p99_ms")} subtitle="99th percentile" />
            </div>

            {/* Stage Distribution Charts using consistent Stage Colors */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {[
                { title: "G1 Input Guardrail Outcomes", data: g1Data, color: "var(--stage-g1)" },
                { title: "G2 Passage Check Outcomes", data: g2Data, color: "var(--stage-g2)" },
                { title: "G3 Claim Verifier Outcomes", data: g3Data, color: "var(--stage-g3)" },
              ].map((chart) => (
                <ChartContainer key={chart.title} title={chart.title} heightClass="h-56">
                  {chart.data.length === 0 ? (
                    <EmptyState title="No Observations" description="No live counts recorded yet." className="h-full" />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chart.data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--chart-axis)" }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--chart-axis)" }} />
                        <RechartsTooltip />
                        <Bar dataKey="count" fill={chart.color} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </ChartContainer>
              ))}
            </div>

            <Card
              title="Component Health & Installed Packages"
              subtitle="Live runtime status reported by the backend."
              refreshing={isRefreshing}
            >
              {!health ? (
                <EmptyState
                  title="Component Health Unavailable"
                  description="Connect to the backend API to inspect subsystem health."
                />
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {Object.entries(health.components || {}).map(([comp, state]) => (
                      <div
                        key={comp}
                        className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3 space-y-1.5"
                      >
                        <div className="text-[12px] font-mono text-[var(--text-2)]">{comp}</div>
                        <StatusBadge label={state} />
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(health.dependencies || {}).map(([pkg, ok]) => (
                      <StatusBadge
                        key={pkg}
                        label={`${pkg}: ${ok ? "installed" : "missing"}`}
                        tone={ok ? "ok" : "muted"}
                      />
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}

        {activeTab === "raw" && (
          <CollapsibleSection title="Show raw JSON" defaultOpen={false}>
            <JsonViewer
              data={{ monitoring, health, filtered_window_events: windowLogs.length }}
              title="Monitoring Telemetry Snapshot"
              maxHeightClass="max-h-72"
            />
          </CollapsibleSection>
        )}
      </div>
        </>
      )}
    </div>
  );
};
