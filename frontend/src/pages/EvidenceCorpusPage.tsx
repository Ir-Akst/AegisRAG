import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Database, Eye, FileUp, PlusCircle, Search } from "lucide-react";
import {
  Button,
  Card,
  ClampText,
  CodeBlock,
  CollapsibleSection,
  DataTable,
  EmptyState,
  ErrorState,
  Input,
  JsonViewer,
  MetricCard,
  PageHeader,
  Pagination,
  Select,
  SideDrawer,
  StatusBadge,
  Tabs,
  Textarea,
} from "../components";
import { useAppContext } from "../app/AppContext";
import type { CandidateDocInput, EvidenceIngestApiResponse } from "../types/api";
import { formatTimestamp } from "../utils/formatters";

interface LibraryEntry {
  doc_id: string;
  title: string;
  source: string;
  provenance: string;
  contentType: string;
  trustScore: number | null;
  ingestionDate: string;
  status: string;
  text: string;
  metadata: Record<string, unknown>;
}

export const EvidenceCorpusPage: React.FC = () => {
  const { api, health, connectionState, demoMode, refreshTelemetry, pushToast } = useAppContext();

  const [docId, setDocId] = useState("");
  const [title, setTitle] = useState("");
  const [sourceId, setSourceId] = useState("manual_ref");
  const [sourceUrl, setSourceUrl] = useState("");
  const [provenance, setProvenance] = useState("verified_internal");
  const [contentType, setContentType] = useState("text/plain");
  const [metadataJson, setMetadataJson] = useState("{}");
  const [text, setText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastIngest, setLastIngest] = useState<EvidenceIngestApiResponse | null>(null);
  const [validationState, setValidationState] = useState<"IDLE" | "VALID" | "INVALID">("IDLE");

  const [corpusEntries, setCorpusEntries] = useState<LibraryEntry[]>([]);
  const [corpusLoading, setCorpusLoading] = useState(false);
  const [recentSessionCount, setRecentSessionCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState(() => {
    try {
      const saved = globalThis.localStorage?.getItem("aegisrag_evidence_filters");
      return saved ? JSON.parse(saved).searchQuery || "" : "";
    } catch {
      return "";
    }
  });
  const [sourceFilter, setSourceFilter] = useState(() => {
    try {
      const saved = globalThis.localStorage?.getItem("aegisrag_evidence_filters");
      return saved ? JSON.parse(saved).sourceFilter || "" : "";
    } catch {
      return "";
    }
  });
  const [statusFilter, setStatusFilter] = useState(() => {
    try {
      const saved = globalThis.localStorage?.getItem("aegisrag_evidence_filters");
      return saved ? JSON.parse(saved).statusFilter || "" : "";
    } catch {
      return "";
    }
  });
  const [sortField, setSortField] = useState<"doc_id" | "source" | "ingestionDate">("ingestionDate");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    try {
      globalThis.localStorage?.setItem(
        "aegisrag_evidence_filters",
        JSON.stringify({ searchQuery, sourceFilter, statusFilter })
      );
    } catch {
      // ignore storage errors
    }
  }, [searchQuery, sourceFilter, statusFilter]);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [inspectedEntry, setInspectedEntry] = useState<LibraryEntry | null>(null);
  const [activeTab, setActiveTab] = useState("summary");

  const backendDisabled = !demoMode && connectionState === "offline";

  const loadCorpusPreview = useCallback(async () => {
    setCorpusLoading(true);
    try {
      const ret = await api.retrieveEvidence("water paris aes paracetamol evidence security", 20);
      const mapped: LibraryEntry[] = ret.items.map((item) => ({
        doc_id: item.doc_id,
        title: String(item.metadata?.title || item.doc_id),
        source: item.source_id || item.provenance || "unknown",
        provenance: item.provenance || "unknown",
        contentType: String(item.metadata?.content_type || "text/plain"),
        trustScore: typeof item.metadata?.trust_score === "number" ? item.metadata.trust_score : null,
        ingestionDate: String(item.metadata?.ingested_at || "Active Corpus"),
        status: "INDEXED",
        text: item.text_preview,
        metadata: item.metadata || {},
      }));
      setCorpusEntries((prev) => {
        const byId = new Map<string, LibraryEntry>();
        for (const p of prev) byId.set(p.doc_id, p);
        for (const m of mapped) {
          if (!byId.has(m.doc_id)) byId.set(m.doc_id, m);
        }
        return Array.from(byId.values());
      });
    } catch {
      // Handled gracefully by empty state
    } finally {
      setCorpusLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadCorpusPreview();
  }, [loadCorpusPreview]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setTitle(file.name.replace(/\.[^.]+$/, ""));
      setContentType(file.type || (file.name.endsWith(".json") ? "application/json" : "text/plain"));
      setText(content);
      setValidationState(content.trim() ? "VALID" : "INVALID");
      pushToast(`Loaded file: ${file.name}`, { tone: "info" });
    } catch {
      setError("Unable to read uploaded file.");
    }
  };

  const handleIngestSingle = async () => {
    if (!text.trim()) {
      setValidationState("INVALID");
      setError("Evidence passage text cannot be empty.");
      return;
    }
    let parsedMeta: Record<string, unknown> = {};
    if (metadataJson.trim()) {
      try {
        parsedMeta = JSON.parse(metadataJson) as Record<string, unknown>;
      } catch {
        setValidationState("INVALID");
        setError("Metadata must be valid JSON.");
        return;
      }
    }

    setValidationState("VALID");
    setLoading(true);
    setError(null);
    try {
      const resolvedId = docId.trim() || `doc_${Date.now().toString(36)}`;
      const nowIso = new Date().toISOString();
      const doc: CandidateDocInput = {
        doc_id: resolvedId,
        text: text.trim(),
        source_id: sourceId.trim() || "operator_console",
        provenance: provenance.trim() || "operator_ingested",
        metadata: {
          ...parsedMeta,
          title: title.trim() || resolvedId,
          content_type: contentType,
          ...(sourceUrl.trim() ? { source_url: sourceUrl.trim() } : {}),
          ingested_at: nowIso,
          ingested_via: "aegisrag_console",
        },
      };
      const res = await api.ingestEvidence([doc]);
      setLastIngest(res);
      setRecentSessionCount((c) => c + res.ingested_count);

      setCorpusEntries((prev) => [
        {
          doc_id: resolvedId,
          title: title.trim() || resolvedId,
          source: sourceId.trim() || "operator_console",
          provenance: provenance.trim() || "operator_ingested",
          contentType,
          trustScore: null,
          ingestionDate: nowIso,
          status: "INGESTED",
          text: text.trim(),
          metadata: doc.metadata || {},
        },
        ...prev.filter((p) => p.doc_id !== resolvedId),
      ]);

      setText("");
      setDocId("");
      setTitle("");
      pushToast("Document added to knowledge base", {
        description: `Stored ${res.ingested_count} document(s). Total: ${res.total_corpus_size}`,
        tone: "ok",
      });
      await refreshTelemetry();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evidence ingestion failed");
    } finally {
      setLoading(false);
    }
  };

  const uniqueSources = useMemo(
    () => Array.from(new Set(corpusEntries.map((e) => e.source))).filter(Boolean),
    [corpusEntries]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return corpusEntries
      .filter((entry) => {
        if (sourceFilter && entry.source !== sourceFilter) return false;
        if (statusFilter && entry.status !== statusFilter) return false;
        if (!q) return true;
        return (
          entry.doc_id.toLowerCase().includes(q) ||
          entry.title.toLowerCase().includes(q) ||
          entry.source.toLowerCase().includes(q) ||
          entry.text.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const av = a[sortField];
        const bv = b[sortField];
        const cmp = String(av).localeCompare(String(bv));
        return sortAsc ? cmp : -cmp;
      });
  }, [corpusEntries, searchQuery, sortAsc, sortField, sourceFilter, statusFilter]);

  const pagedEntries = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredEntries.slice(start, start + pageSize);
  }, [filteredEntries, page]);

  const columns = [
    {
      key: "doc_id",
      header: "Document",
      render: (r: LibraryEntry) => (
        <div>
          <div className="text-[13px] font-medium text-[var(--text)]">{r.title}</div>
          <div className="font-mono text-[11px] text-[var(--text-3)]">{r.doc_id}</div>
        </div>
      ),
    },
    {
      key: "source",
      header: "Source",
      render: (r: LibraryEntry) => (
        <div>
          <div className="font-mono text-[12px] text-[var(--text)]">{r.source}</div>
          <div className="font-mono text-[11px] text-[var(--text-3)]">{r.contentType}</div>
        </div>
      ),
    },
    {
      key: "trust",
      header: "Trust",
      align: "right" as const,
      render: (r: LibraryEntry) => (
        <span className="font-mono text-[12px]">
          {r.trustScore !== null ? r.trustScore.toFixed(3) : "—"}
        </span>
      ),
    },
    {
      key: "date",
      header: "Added",
      render: (r: LibraryEntry) => (
        <span className="text-[12px] text-[var(--text-2)]">
          {r.ingestionDate === "Active Corpus" ? "Active Corpus" : formatTimestamp(r.ingestionDate)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r: LibraryEntry) => <StatusBadge label={r.status} tone="ok" />,
    },
    {
      key: "actions",
      header: "Action",
      align: "right" as const,
      render: (r: LibraryEntry) => (
        <Button
          variant="secondary"
          size="xs"
          onClick={(e) => {
            e.stopPropagation();
            setInspectedEntry(r);
          }}
          icon={<Eye className="w-3 h-3" />}
        >
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Evidence & Corpus Management"
        subtitle="Add verified documents to the knowledge base and browse stored passages."
        actions={
          health?.components?.retrieval ? (
            <StatusBadge label={`Retrieval: ${health.components.retrieval}`} />
          ) : undefined
        }
      />

      {/* Max 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Documents Stored"
          value={health ? health.corpus_documents : "Unavailable"}
          icon={<Database className="w-4 h-4" strokeWidth={1.75} />}
        />
        <MetricCard
          label="Visible Passages"
          value={corpusEntries.length || (health ? health.corpus_documents : "Unavailable")}
          subtitle="Loaded in library view"
        />
        <MetricCard
          label="Distinct Sources"
          value={uniqueSources.length || "Unavailable"}
          subtitle="Source identifiers"
        />
        <MetricCard
          label="Added This Session"
          value={!health && recentSessionCount === 0 ? "Unavailable" : recentSessionCount}
          subtitle={lastIngest ? `Total corpus: ${lastIngest.total_corpus_size}` : !health ? "No data yet" : "Session count"}
        />
      </div>

      {error && (
        <ErrorState
          title="Ingestion Error"
          message={error}
          onRetry={() => void handleIngestSingle()}
        />
      )}

      {/* Simplified Primary Add-Document Card */}
      <Card
        title="Add Verified Document"
        subtitle="Paste text or upload a file to store new evidence in the corpus."
        actions={
          <StatusBadge
            label={`Input: ${validationState}`}
            tone={validationState === "VALID" ? "ok" : validationState === "INVALID" ? "danger" : "muted"}
          />
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <Input
                label="Document Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. NIST SP 800-197 Standard"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[13px] font-medium text-[var(--text-2)]">
                Upload File (Optional)
              </label>
              <label className="h-9 flex items-center justify-center gap-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)] px-3 text-[13px] font-medium cursor-pointer hover:bg-[var(--surface)]">
                <FileUp className="w-3.5 h-3.5 text-[var(--text-3)]" />
                <span>Choose .txt / .md / .json</span>
                <input
                  type="file"
                  accept=".txt,.md,.json,.jsonl"
                  onChange={(e) => void handleFileUpload(e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <Textarea
            label="Evidence Text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setValidationState(e.target.value.trim() ? "VALID" : "INVALID");
            }}
            placeholder="Paste authoritative passage text..."
            className="min-h-[96px]"
          />

          <CollapsibleSection
            title="Advanced: document ID, source, provenance & metadata JSON"
            subtitle={`Source: ${sourceId || "default"}`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                label="Document ID (Optional)"
                value={docId}
                onChange={(e) => setDocId(e.target.value)}
                placeholder="Auto-generated if blank"
              />
              <Input label="Source ID" value={sourceId} onChange={(e) => setSourceId(e.target.value)} />
              <Input label="Provenance" value={provenance} onChange={(e) => setProvenance(e.target.value)} />
              <Select
                label="Content Type"
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
                options={[
                  { label: "text/plain", value: "text/plain" },
                  { label: "text/markdown", value: "text/markdown" },
                  { label: "application/json", value: "application/json" },
                ]}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="Source URL (Optional)"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
              />
              <Textarea
                label="Custom Metadata JSON"
                monospace
                value={metadataJson}
                onChange={(e) => setMetadataJson(e.target.value)}
              />
            </div>
          </CollapsibleSection>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[12px] text-[var(--text-3)]">
              {backendDisabled
                ? "Needs backend connection to add evidence."
                : "Backend automatically removes unsafe ground-truth label fields."}
            </span>
            <Button
              variant="primary"
              loading={loading}
              loadingText="Adding…"
              disabled={backendDisabled}
              onClick={() => void handleIngestSingle()}
              icon={<PlusCircle className="w-3.5 h-3.5" />}
            >
              Add Evidence
            </Button>
          </div>
        </div>
      </Card>

      {/* Secondary Views Behind Tabs */}
      <div className="space-y-4">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "summary", label: "Library (Summary)", badge: filteredEntries.length },
            { id: "details", label: "Ingestion Receipt" },
            { id: "raw", label: "Raw JSON" },
          ]}
        />

        {activeTab === "summary" && (
          <Card
            title="Stored Evidence Library"
            subtitle="Search and click any document row to inspect full passage text."
            refreshing={corpusLoading && corpusEntries.length > 0}
            actions={
              <Button
                variant="secondary"
                size="xs"
                onClick={() => setSortAsc((a) => !a)}
                icon={<ArrowUpDown className="w-3 h-3" />}
              >
                {sortAsc ? "Oldest / A-Z" : "Newest / Z-A"}
              </Button>
            }
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <Input
                  label="Search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="ID, title, source, text..."
                  leftIcon={<Search className="w-3.5 h-3.5" />}
                />
                <Select
                  label="Source"
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { label: "All Sources", value: "" },
                    ...uniqueSources.map((s) => ({ label: s, value: s })),
                  ]}
                />
                <Select
                  label="Status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { label: "All Statuses", value: "" },
                    { label: "INDEXED", value: "INDEXED" },
                    { label: "INGESTED", value: "INGESTED" },
                  ]}
                />
                <Select
                  label="Sort By"
                  value={sortField}
                  onChange={(e) => setSortField(e.target.value as "doc_id" | "source" | "ingestionDate")}
                  options={[
                    { label: "Date Added", value: "ingestionDate" },
                    { label: "Document ID", value: "doc_id" },
                    { label: "Source", value: "source" },
                  ]}
                />
              </div>

              <DataTable
                columns={columns}
                data={pagedEntries}
                rowKey={(r) => r.doc_id}
                loading={corpusLoading}
                onRowClick={(r) => setInspectedEntry(r)}
                emptyState={
                  <EmptyState
                    title="No Evidence Documents Found"
                    description="Connect to the backend API or add a document above to populate the library."
                  />
                }
              />

              <Pagination
                page={page}
                pageSize={pageSize}
                total={filteredEntries.length}
                onPageChange={setPage}
              />
            </div>
          </Card>
        )}

        {activeTab === "details" && (
          <Card title="Last Ingestion Receipt">
            {lastIngest ? (
              <div className="space-y-3">
                <div className="text-[13px] text-[var(--text)]">
                  Ingested <strong>{lastIngest.ingested_count}</strong> document(s):{" "}
                  <span className="font-mono">{lastIngest.document_ids.join(", ")}</span> (
                  {formatTimestamp(lastIngest.timestamp)})
                </div>
                <JsonViewer data={lastIngest} title="Backend Ingestion Receipt" maxHeightClass="max-h-60" />
              </div>
            ) : (
              <EmptyState
                title="No Document Added Yet This Session"
                description="Use the Add Verified Document form above to ingest a passage and view its receipt."
              />
            )}
          </Card>
        )}

        {activeTab === "raw" && (
          <CollapsibleSection title="Show raw JSON" defaultOpen={false}>
            <JsonViewer data={corpusEntries} title="Loaded Corpus Entries" maxHeightClass="max-h-72" />
          </CollapsibleSection>
        )}
      </div>

      {/* Document Drawer */}
      <SideDrawer
        open={Boolean(inspectedEntry)}
        onClose={() => setInspectedEntry(null)}
        title={inspectedEntry ? inspectedEntry.title : ""}
        subtitle={inspectedEntry ? `doc_id=${inspectedEntry.doc_id} • source=${inspectedEntry.source}` : undefined}
      >
        {inspectedEntry && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge label={inspectedEntry.status} tone="ok" />
              <StatusBadge label={inspectedEntry.provenance} tone="info" />
              <StatusBadge label={inspectedEntry.contentType} tone="muted" dot={false} />
            </div>
            <ClampText text={inspectedEntry.text} lines={4} />
            <CollapsibleSection title="Show full text & metadata JSON" defaultOpen={false}>
              <CodeBlock code={inspectedEntry.text} title="Full Passage Text" maxHeightClass="max-h-60" />
              <JsonViewer data={inspectedEntry.metadata} title="Document Metadata" maxHeightClass="max-h-60" />
            </CollapsibleSection>
          </div>
        )}
      </SideDrawer>
    </div>
  );
};
