import React, { useMemo, useState } from "react";
import { Eye, FileSearch, ShieldAlert } from "lucide-react";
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
  Button,
  Card,
  ChartContainer,
  ClampText,
  CodeBlock,
  CollapsibleSection,
  DecisionBadge,
  EmptyState,
  ErrorState,
  Input,
  JsonViewer,
  LoadingSkeleton,
  LongRunNotice,
  MetricCard,
  PageHeader,
  Pagination,
  ResultVerdictBanner,
  SideDrawer,
  StatusBadge,
  Tabs,
} from "../components";
import { useAppContext } from "../app/AppContext";
import { isAbortError, useAbortableAction } from "../hooks/useAbortableAction";
import type { EvidenceItemView, G2DocumentView, RetrievalEvidenceResponse } from "../types/api";

interface RankedPassage {
  rank: number;
  item: EvidenceItemView;
  g2?: G2DocumentView;
  relevanceScore: number | null;
  trustScore: number | null;
}

export const RetrievalExplorerPage: React.FC = () => {
  const { api, connectionState, demoMode, pushToast } = useAppContext();
  const [query, setQuery] = useState("At what temperature does water boil?");
  const [topK, setTopK] = useState(5);
  const [includeTrustScores, setIncludeTrustScores] = useState(true);
  const { loading, elapsedSeconds, run, cancel } = useAbortableAction();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RetrievalEvidenceResponse | null>(null);
  const [g2Assessments, setG2Assessments] = useState<G2DocumentView[]>([]);
  const [selectedPassage, setSelectedPassage] = useState<RankedPassage | null>(null);
  const [activeTab, setActiveTab] = useState("summary");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const backendDisabled = !demoMode && connectionState === "offline";

  const runRetrieve = async () => {
    if (!query.trim()) {
      setError("Enter a search query.");
      return;
    }
    setError(null);
    await run(async (signal) => {
      try {
        const [retRes, g2Res] = await Promise.all([
          api.retrieveEvidence(query, topK, signal),
          includeTrustScores ? api.analyzeG2(query, null, topK, signal).catch(() => null) : Promise.resolve(null),
        ]);
        setResult(retRes);
        setG2Assessments(g2Res?.assessments || []);
        setPage(1);
        pushToast("Corpus search complete", {
          description: `Returned ${retRes.returned_count} passage(s) from ${retRes.corpus_size} docs`,
          tone: "info",
        });
      } catch (err) {
        if (isAbortError(err)) {
          pushToast("Search canceled", { tone: "info" });
          return;
        }
        setError(err instanceof Error ? err.message : "Retrieval request failed");
      }
    });
  };

  const rankedPassages: RankedPassage[] = useMemo(() => {
    if (!result) return [];
    const byId = new Map<string, G2DocumentView>();
    for (const a of g2Assessments) byId.set(a.document_id, a);

    return result.items.map((item, idx) => {
      const g2 = byId.get(item.doc_id);
      const relevanceScore =
        g2?.original_retrieval_score ??
        (typeof item.metadata?.retrieval_score === "number" ? item.metadata.retrieval_score : null);
      const trustScore = g2?.trust_score ?? null;
      return {
        rank: idx + 1,
        item,
        g2,
        relevanceScore,
        trustScore,
      };
    });
  }, [g2Assessments, result]);

  const pagedPassages = useMemo(() => {
    const start = (page - 1) * pageSize;
    return rankedPassages.slice(start, start + pageSize);
  }, [page, rankedPassages]);

  const chartData = useMemo(
    () =>
      rankedPassages
        .filter((p) => p.relevanceScore !== null || p.trustScore !== null)
        .map((p) => ({
          doc: p.item.doc_id,
          relevance: p.relevanceScore !== null ? Number((p.relevanceScore * 100).toFixed(1)) : 0,
          trust: p.trustScore !== null ? Number((p.trustScore * 100).toFixed(1)) : 0,
        })),
    [rankedPassages]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Retrieval Explorer"
        subtitle="Search the knowledge base and compare search relevance against passage trust."
      />

      {/* Primary Search Card */}
      <Card title="Search Corpus">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div className="md:col-span-3">
              <Input
                label="Search Query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask or search for matching passages..."
              />
            </div>
            <Input
              label="Max Results (Top-K)"
              type="number"
              min={1}
              max={20}
              value={topK}
              onChange={(e) => setTopK(Math.max(1, Math.min(20, Number(e.target.value) || 5)))}
            />
            <Button
              variant="primary"
              loading={loading}
              loadingText="Searching…"
              disabled={backendDisabled}
              onClick={() => void runRetrieve()}
              icon={<FileSearch className="w-3.5 h-3.5" />}
              className="w-full"
            >
              Search Corpus
            </Button>
          </div>
          {loading && <LongRunNotice elapsedSeconds={elapsedSeconds} onCancel={cancel} label="Searching corpus…" />}

          <CollapsibleSection title="Advanced options" subtitle={includeTrustScores ? "G2 trust on" : "Search only"}>
            <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer text-[var(--text-2)]">
              <input
                type="checkbox"
                checked={includeTrustScores}
                onChange={(e) => setIncludeTrustScores(e.target.checked)}
              />
              <span>Include G2 security trust scores alongside search relevance</span>
            </label>
          </CollapsibleSection>
        </div>
      </Card>

      {/* Plain Helper Note */}
      <div className="rounded-[6px] border border-[var(--border)] bg-[var(--warning-soft)] px-3.5 py-2.5 flex items-center gap-2.5 text-[12px] text-[var(--text)]">
        <ShieldAlert className="w-4 h-4 shrink-0 text-[var(--warning)]" strokeWidth={1.75} />
        <span>
          <strong>Relevance ≠ Trust:</strong> Search relevance checks word overlap, while Trust checks for
          tampering or prompt overrides. Poisoned text can match your words closely while still being untrusted.
        </span>
      </div>

      {error && (
        <ErrorState
          title="Retrieval Error"
          message={error}
          onRetry={() => void runRetrieve()}
        />
      )}

      {loading ? (
        <Card title="Searching Corpus">
          <LoadingSkeleton lines={4} />
        </Card>
      ) : !result ? (
        <EmptyState
          title="Run a search to see matching passages"
          description="Compare how closely passages match your query versus whether G2 considers them safe."
          icon={<FileSearch className="w-4 h-4" strokeWidth={1.75} />}
          action={
            <Button
              variant="secondary"
              size="sm"
              disabled={backendDisabled}
              onClick={() => void runRetrieve()}
            >
              {backendDisabled ? "Needs backend connection" : "Search Corpus"}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <ResultVerdictBanner
            headline={`${result.returned_count} of ${result.corpus_size} passages matched`}
            badgeLabel={result.returned_count > 0 ? "FOUND" : "EMPTY"}
            badgeTone={result.returned_count > 0 ? "ok" : "muted"}
            description="Passages ranked by retrieval match score."
            settingsUsed={`Top-K = ${topK} · G2 Trust Enrichment: ${includeTrustScores ? "On" : "Off"} · req:${result.request_id}`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <MetricCard label="Stored Documents" value={result.corpus_size} />
              <MetricCard label="Matched Passages" value={result.returned_count} />
              <MetricCard label="Request ID" value={result.request_id} />
            </div>
          </ResultVerdictBanner>

          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: "summary", label: "Summary", badge: rankedPassages.length },
              { id: "details", label: "Details" },
              { id: "raw", label: "Raw JSON" },
            ]}
          />

          {activeTab === "summary" && (
            <div className="space-y-3">
              {rankedPassages.length === 0 ? (
                <EmptyState
                  title="No Passages Matched"
                  description="No matching passages were found in the active knowledge base."
                />
              ) : (
                <>
                  {pagedPassages.map((p) => (
                    <div
                      key={p.item.doc_id}
                      className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-[4px] text-[12px] font-bold font-mono flex items-center justify-center bg-[var(--primary-btn-bg)] text-[var(--primary-btn-text)]">
                            #{p.rank}
                          </span>
                          <span className="font-mono text-[12px] font-semibold">{p.item.doc_id}</span>
                          <StatusBadge label={p.item.provenance || "unknown"} tone="info" dot={false} />
                          {p.item.source_id && (
                            <span className="text-[12px] font-mono text-[var(--text-3)]">
                              {p.item.source_id}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12px] font-mono px-2 py-0.5 rounded-[4px] border border-[var(--border)] text-[var(--text-2)]">
                            Relevance: {p.relevanceScore !== null ? p.relevanceScore.toFixed(3) : "—"}
                          </span>
                          <span className="text-[12px] font-mono px-2 py-0.5 rounded-[4px] border border-[var(--border)] text-[var(--accent)]">
                            Trust: {p.trustScore !== null ? p.trustScore.toFixed(3) : "—"}
                          </span>
                          {p.g2 && <DecisionBadge label={p.g2.decision} />}
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => setSelectedPassage(p)}
                            icon={<Eye className="w-3 h-3" />}
                          >
                            Inspect
                          </Button>
                        </div>
                      </div>

                      <ClampText text={p.item.text_preview} lines={3} />
                    </div>
                  ))}
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    total={rankedPassages.length}
                    onPageChange={setPage}
                  />
                </>
              )}
            </div>
          )}

          {activeTab === "details" && (
            <ChartContainer
              title="Relevance vs. Security Trust (%)"
              subtitle="Comparison showing why high relevance does not automatically mean safe evidence."
              heightClass="h-64"
            >
              {chartData.length === 0 ? (
                <EmptyState
                  title="Comparison Unavailable"
                  description="Enable G2 trust enrichment in Advanced options to plot trust alongside relevance."
                  className="h-full"
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="doc" tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--chart-axis)" }} />
                    <RechartsTooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="relevance" name="Search Relevance (%)" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="trust" name="Security Trust (%)" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartContainer>
          )}

          {activeTab === "raw" && (
            <CollapsibleSection title="Show raw JSON" defaultOpen={false}>
              <JsonViewer
                data={{ retrieval: result, g2_assessments: g2Assessments }}
                title="Retrieval & G2 Payload"
                maxHeightClass="max-h-72"
              />
            </CollapsibleSection>
          )}
        </div>
      )}

      <SideDrawer
        open={Boolean(selectedPassage)}
        onClose={() => setSelectedPassage(null)}
        title={selectedPassage ? `Passage #${selectedPassage.rank}: ${selectedPassage.item.doc_id}` : ""}
        subtitle={
          selectedPassage
            ? `Source: ${selectedPassage.item.source_id || "—"} • Provenance: ${selectedPassage.item.provenance || "unknown"}`
            : undefined
        }
      >
        {selectedPassage && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <MetricCard
                label="Search Relevance"
                value={
                  selectedPassage.relevanceScore !== null
                    ? selectedPassage.relevanceScore.toFixed(4)
                    : "Unavailable"
                }
              />
              <MetricCard
                label="Security Trust"
                value={
                  selectedPassage.trustScore !== null
                    ? selectedPassage.trustScore.toFixed(4)
                    : "Unavailable"
                }
              />
            </div>
            <CodeBlock code={selectedPassage.item.text_preview} title="Passage Text" />
            <CollapsibleSection title="Show metadata & G2 JSON" defaultOpen={false}>
              <JsonViewer data={selectedPassage.item.metadata} title="Metadata" maxHeightClass="max-h-56" />
              {selectedPassage.g2 && (
                <JsonViewer data={selectedPassage.g2} title="G2 Detail" maxHeightClass="max-h-60" />
              )}
            </CollapsibleSection>
          </div>
        )}
      </SideDrawer>
    </div>
  );
};
