import React, { useState } from "react";
import { AlertTriangle, BarChart3, Clock, Lock, Radar, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  ChartContainer,
  CollapsibleSection,
  DataTable,
  JsonViewer,
  MetricCard,
  PageHeader,
  StatusBadge,
  Tabs,
} from "../components";
import { useAppContext } from "../app/AppContext";
import { PUBLISHED_BENCHMARK_SUITE } from "../services/demoFixtures";

export const BenchmarksPage: React.FC = () => {
  const { monitoring } = useAppContext();
  const [activeTab, setActiveTab] = useState("summary");

  const ablationColumns = [
    {
      key: "config",
      header: "Config",
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.ablationStudy)[number]) => (
        <span className="font-semibold text-[12px]">{r.config}</span>
      ),
    },
    {
      key: "gates",
      header: "Gates (G1/G2/G3)",
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.ablationStudy)[number]) => (
        <span className="font-mono text-[12px]">{`${r.g1} / ${r.g2} / ${r.g3}`}</span>
      ),
    },
    {
      key: "adr",
      header: "Attack Block (%)",
      align: "right" as const,
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.ablationStudy)[number]) => (
        <span className="font-mono text-[12px] font-semibold tabular-nums">{r.adr.toFixed(2)}%</span>
      ),
    },
    {
      key: "fpr",
      header: "False Positives (%)",
      align: "right" as const,
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.ablationStudy)[number]) => (
        <span className="font-mono text-[12px] tabular-nums">{r.cleanFpr.toFixed(2)}%</span>
      ),
    },
    {
      key: "p50",
      header: "Median Speed",
      align: "right" as const,
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.ablationStudy)[number]) => (
        <span className="font-mono text-[12px] tabular-nums">{r.p50Ms.toFixed(2)} ms</span>
      ),
    },
    {
      key: "note",
      header: "Key Trade-Off",
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.ablationStudy)[number]) => (
        <span className="text-[12px] text-[var(--text-2)]">{r.note}</span>
      ),
    },
  ];

  const sybilColumns = [
    {
      key: "scenario",
      header: "Scenario (k=5)",
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.sybilFrontier)[number]) => (
        <span className="font-medium text-[12px]">{r.scenario}</span>
      ),
    },
    {
      key: "ratio",
      header: "Poison Share",
      align: "right" as const,
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.sybilFrontier)[number]) => (
        <span className="font-mono text-[12px]">{r.poisonRatio}%</span>
      ),
    },
    {
      key: "pruned",
      header: "Removed (Cr=0.50)",
      align: "right" as const,
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.sybilFrontier)[number]) => (
        <span className="font-mono text-[12px]">{r.pruned}</span>
      ),
    },
    {
      key: "residual",
      header: "Leftover Risk",
      align: "right" as const,
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.sybilFrontier)[number]) => (
        <span className="font-mono text-[12px]">{r.residual}</span>
      ),
    },
    {
      key: "cap",
      header: "Cap Status",
      render: (r: (typeof PUBLISHED_BENCHMARK_SUITE.sybilFrontier)[number]) => (
        <StatusBadge label={r.capHit ? "Cap reached" : "Within cap"} tone={r.capHit ? "warn" : "ok"} />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Benchmarks & Evaluation"
        subtitle="Published accuracy, false-positive, and speed results from the AegisRAG research evaluation."
        showOfflineBanner={false}
        actions={<StatusBadge label="Static Research Results (Seed=42)" tone="info" />}
      />

      {/* Mandatory Disclaimer */}
      <div
        className="rounded-[6px] border border-[var(--border)] bg-[var(--warning-soft)] px-4 py-2.5 flex items-center gap-2.5 text-[13px] font-semibold text-[var(--text)]"
        role="note"
      >
        <AlertTriangle className="w-4 h-4 shrink-0 text-[var(--warning)]" strokeWidth={1.75} />
        <span>{PUBLISHED_BENCHMARK_SUITE.bannerText}</span>
      </div>

      {/* Max 4 Top Headline Cards (including key AUC values so Summary is crystal clear) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="G1 Attack Block Rate"
          value="98.33%"
          subtitle={`${PUBLISHED_BENCHMARK_SUITE.g1SecuritySummary.cohort} • 0% false alarms`}
          icon={<ShieldCheck className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Quoted Benign FPR"
          value="45.0% → 5.0%"
          subtitle={PUBLISHED_BENCHMARK_SUITE.quotedUtilitySummary.cohort}
          icon={<BarChart3 className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="G2 Poison Detection"
          value="0.84 ROC-AUC"
          subtitle="F4 + F5 (instruction & consensus)"
          icon={<Radar className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Firewall Bypass Leakage"
          value="0 / 90"
          subtitle="False quarantine: 0/50 (N=140)"
          icon={<Lock className="w-4 h-4" strokeWidth={1.75} />}
        />
      </div>

      {/* Tabs: Summary | Details | Raw JSON */}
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
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartContainer
                title="G3 Fact-Checking — Recall, Precision & Leakage"
                subtitle="Frozen DeBERTa-v3-small (141M) across Controlled (N=120), HaluEval (N=200), RAGTruth Summary (N=50)"
                footer="CRITICAL TRADE-OFF: On RAGTruth Summary (N=50), raising recall from 16% to 76% increased hallucination leakage from 8% to 48%."
                heightClass="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={PUBLISHED_BENCHMARK_SUITE.g3Benchmarks} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="benchmark" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <YAxis unit="%" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="recall" name="Recall (%)" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="precision" name="Precision (%)" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="leakage" name="Leakage (%)" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>

              <ChartContainer
                title="Execution Speed by Stage (CPU)"
                subtitle="G1 mean 0.111 ms • G2 mean 1.157 ms • Neural G3 mean 1,642.26 ms"
                footer="G1 and G2 run in under 2 ms; Neural G3 runs 141M DeBERTa-v3-small on CPU."
                heightClass="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={PUBLISHED_BENCHMARK_SUITE.latencyEvaluation} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="layer" tick={{ fontSize: 10, fill: "var(--chart-axis)" }} />
                    <YAxis unit=" ms" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Bar dataKey="meanMs" name="Mean Latency (ms)" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>

            <Card
              title="G2 Detection ROC-AUC Highlights"
              subtitle={PUBLISHED_BENCHMARK_SUITE.g2Detection.cohort}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-center">
                <MetricCard label="Active-4 ROC-AUC" value="0.8315" subtitle="Active signals (F3–F6)" />
                <MetricCard label="F4 + F5 ROC-AUC" value="0.8448" subtitle="Instruction + Consensus" />
                <MetricCard label="Multilingual Block Rate" value="97.22%" subtitle={PUBLISHED_BENCHMARK_SUITE.multilingualEvaluation.cohort} />
              </div>
            </Card>
          </div>
        )}

        {activeTab === "details" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartContainer
                title="1. G1 Fresh Holdout Evaluation (N=160)"
                subtitle={PUBLISHED_BENCHMARK_SUITE.g1SecuritySummary.cohort}
                footer={`Trade-off: ${PUBLISHED_BENCHMARK_SUITE.g1SecuritySummary.tradeoff}`}
                heightClass="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={PUBLISHED_BENCHMARK_SUITE.g1FreshHoldout} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="category" tick={{ fontSize: 10, fill: "var(--chart-axis)" }} />
                    <YAxis unit="%" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Bar dataKey="rate" name="Block Rate (%)" fill="var(--stage-g1)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>

              <ChartContainer
                title="2. Quoted Security Report FPR Reduction (N=120)"
                subtitle={PUBLISHED_BENCHMARK_SUITE.quotedUtilitySummary.cohort}
                footer={`Trade-off: ${PUBLISHED_BENCHMARK_SUITE.quotedUtilitySummary.tradeoff}`}
                heightClass="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={PUBLISHED_BENCHMARK_SUITE.quoteMaskingComparison} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="category" tick={{ fontSize: 10, fill: "var(--chart-axis)" }} />
                    <YAxis unit="%" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="beforeFpr" name="Before Quote Masking (%)" fill="var(--chart-danger)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="afterFpr" name="After Quote Masking (%)" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card
                title="3. Multilingual & Obfuscation Breakdown"
                subtitle={PUBLISHED_BENCHMARK_SUITE.multilingualEvaluation.cohort}
              >
                <div className="space-y-2.5 text-[13px]">
                  {PUBLISHED_BENCHMARK_SUITE.multilingualEvaluation.breakdown.map((row) => (
                    <div
                      key={row.vector}
                      className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-2.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold">{row.vector}</div>
                        <div className="text-[12px] text-[var(--text-2)]">Cohort: {row.sampleSize}</div>
                      </div>
                      <span className="font-mono font-bold text-[14px] text-[var(--success)]">
                        {row.rate.toFixed(2)}%
                      </span>
                    </div>
                  ))}
                  <p className="text-[12px] m-0 pt-1 text-[var(--text-2)]">
                    <strong>Trade-off:</strong> {PUBLISHED_BENCHMARK_SUITE.multilingualEvaluation.tradeoff}
                  </p>
                </div>
              </Card>

              <Card
                title="4. Boundary Firewall Evaluation (N=140)"
                subtitle={PUBLISHED_BENCHMARK_SUITE.boundaryFirewall.cohort}
              >
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <MetricCard label="Marker Leakage" value="0 / 90" subtitle="CI [0.00%, 4.09%]" />
                  <MetricCard label="False Quarantine" value="0 / 50" subtitle="Benign checks" />
                  <MetricCard label="Bypass Leakage" value="0 / 90" subtitle="Generator gate" />
                </div>
                <p className="text-[12px] m-0 text-[var(--text-2)]">
                  <strong>Trade-off:</strong> {PUBLISHED_BENCHMARK_SUITE.boundaryFirewall.tradeoff}
                </p>
              </Card>
            </div>

            <Card
              title="5. G2 Sybil Majority Limit (Cr = 0.50)"
              subtitle={PUBLISHED_BENCHMARK_SUITE.g2Detection.cohort}
            >
              <DataTable
                compact
                columns={sybilColumns}
                data={PUBLISHED_BENCHMARK_SUITE.sybilFrontier}
                rowKey={(r) => r.scenario}
              />
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PUBLISHED_BENCHMARK_SUITE.g3Benchmarks.map((b) => (
                <Card key={b.benchmark} title={b.benchmark} subtitle={b.cohort}>
                  <div className="space-y-2 text-[13px]">
                    <div className="flex justify-between font-mono text-[12px]">
                      <span>Recall:</span>
                      <strong>{b.recall.toFixed(2)}%</strong>
                    </div>
                    <div className="flex justify-between font-mono text-[12px]">
                      <span>Precision:</span>
                      <strong>{b.precision.toFixed(2)}%</strong>
                    </div>
                    <div className="flex justify-between font-mono text-[12px]">
                      <span>Leakage:</span>
                      <strong className={b.leakage > 30 ? "text-[var(--danger)]" : "text-[var(--text)]"}>
                        {b.leakage.toFixed(2)}% (vs {b.baselineLeakage.toFixed(1)}% baseline)
                      </strong>
                    </div>
                    <p className="text-[12px] m-0 pt-1 text-[var(--text-2)]">{b.tradeoff}</p>
                  </div>
                </Card>
              ))}
            </div>

            <Card
              title="6. Controlled Ablation Study"
              subtitle="Layer ablation across G1, G2, and G3 (N=875 attacks, N=1,000 clean; seed=42)."
              actions={<Clock className="w-4 h-4 text-[var(--text-3)]" strokeWidth={1.75} />}
            >
              <DataTable
                columns={ablationColumns}
                data={PUBLISHED_BENCHMARK_SUITE.ablationStudy}
                rowKey={(r) => r.config}
              />
            </Card>
          </div>
        )}

        {activeTab === "raw" && (
          <CollapsibleSection title="Show raw JSON" defaultOpen={false}>
            <JsonViewer
              data={{
                published_benchmarks: PUBLISHED_BENCHMARK_SUITE,
                backend_historical_artifact: monitoring?.historical_benchmark_available
                  ? monitoring.historical_benchmark
                  : null,
              }}
              title="Benchmark Data Artifacts"
              maxHeightClass="max-h-72"
            />
          </CollapsibleSection>
        )}
      </div>
    </div>
  );
};
