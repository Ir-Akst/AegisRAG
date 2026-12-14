import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpDown, GitCommitHorizontal, RefreshCw, Search } from "lucide-react";
import {
  Button,
  Card,
  ClampText,
  CollapsibleSection,
  DataTable,
  DecisionBadge,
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
} from "../components";
import { useAppContext } from "../app/AppContext";
import { DEMO_AUDIT_LOGS } from "../services/demoFixtures";
import type { AuditQueryResponse, AuditRecordView } from "../types/api";
import { formatTimestamp, truncateHash } from "../utils/formatters";

export const AuditLogsPage: React.FC = () => {
  const { api, connectionState, demoMode } = useAppContext();

  const [eventType, setEventType] = useState(() => {
    try {
      const saved = globalThis.localStorage?.getItem("aegisrag_audit_filters");
      return saved ? JSON.parse(saved).eventType || "" : "";
    } catch {
      return "";
    }
  });
  const [component, setComponent] = useState(() => {
    try {
      const saved = globalThis.localStorage?.getItem("aegisrag_audit_filters");
      return saved ? JSON.parse(saved).component || "" : "";
    } catch {
      return "";
    }
  });
  const [requestId, setRequestId] = useState("");
  const [searchText, setSearchText] = useState(() => {
    try {
      const saved = globalThis.localStorage?.getItem("aegisrag_audit_filters");
      return saved ? JSON.parse(saved).searchText || "" : "";
    } catch {
      return "";
    }
  });
  const [sortAsc, setSortAsc] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    try {
      globalThis.localStorage?.setItem(
        "aegisrag_audit_filters",
        JSON.stringify({ eventType, component, searchText })
      );
    } catch {
      // ignore storage errors
    }
  }, [component, eventType, searchText]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [auditData, setAuditData] = useState<AuditQueryResponse | null>(null);
  const [traceRequestId, setTraceRequestId] = useState<string | null>(null);

  const backendDisabled = !demoMode && connectionState === "offline";

  const fetchLogs = useCallback(
    async (targetPage = page) => {
      if (demoMode) {
        setAuditData(DEMO_AUDIT_LOGS);
        setError(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await api.getAuditLogs({
          eventType: eventType.trim(),
          component: component.trim(),
          requestId: requestId.trim(),
          page: targetPage,
          pageSize,
        });
        setAuditData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load audit logs");
      } finally {
        setLoading(false);
      }
    },
    [api, component, demoMode, eventType, page, requestId]
  );

  useEffect(() => {
    void fetchLogs(page);
  }, [fetchLogs, page]);

  const filteredItems = useMemo(() => {
    if (!auditData) return [];
    const q = searchText.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(dateFrom).getTime() : null;
    const toMs = dateTo ? new Date(dateTo).getTime() : null;

    return auditData.items
      .filter((item) => {
        const ts = new Date(item.timestamp).getTime();
        if (fromMs !== null && !Number.isNaN(ts) && ts < fromMs) return false;
        if (toMs !== null && !Number.isNaN(ts) && ts > toMs) return false;
        if (!q) return true;
        return (
          item.request_id.toLowerCase().includes(q) ||
          item.component.toLowerCase().includes(q) ||
          item.event_category.toLowerCase().includes(q) ||
          item.decision.toLowerCase().includes(q) ||
          item.outcome.toLowerCase().includes(q) ||
          item.explanation.toLowerCase().includes(q) ||
          item.entry_hash.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (sortAsc ? a.seq - b.seq : b.seq - a.seq));
  }, [auditData, dateFrom, dateTo, searchText, sortAsc]);

  const traceItems = useMemo(() => {
    if (!traceRequestId || !auditData) return [];
    return auditData.items.filter((i) => i.request_id === traceRequestId);
  }, [auditData, traceRequestId]);

  const integrityBadge = (() => {
    if (!auditData) return <StatusBadge label="Integrity Unavailable" tone="muted" />;
    if (auditData.chain_valid) return <StatusBadge label="Hash Chain Verified" tone="ok" />;
    return <StatusBadge label="Integrity Violation" tone="danger" />;
  })();

  const columns = [
    {
      key: "seq",
      header: "Event",
      render: (r: AuditRecordView) => (
        <div>
          <div className="font-mono text-[12px] font-semibold">#{r.seq}</div>
          <div className="text-[11px] text-[var(--text-3)] whitespace-nowrap">
            {formatTimestamp(r.timestamp)}
          </div>
        </div>
      ),
    },
    {
      key: "request_id",
      header: "Request",
      render: (r: AuditRecordView) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setTraceRequestId(r.request_id);
          }}
          className="font-mono text-[12px] underline decoration-dotted cursor-pointer text-[var(--accent)]"
          title="Inspect request trace"
        >
          {r.request_id}
        </button>
      ),
    },
    {
      key: "type_comp",
      header: "Stage / Event",
      render: (r: AuditRecordView) => (
        <div className="space-y-0.5">
          <div className="text-[12px] font-semibold">{r.event_category}</div>
          <div className="text-[11px] font-mono text-[var(--text-2)]">{r.component}</div>
        </div>
      ),
    },
    {
      key: "decision",
      header: "Decision",
      render: (r: AuditRecordView) => (
        <div className="space-y-1">
          <DecisionBadge label={r.decision} />
          <div className="text-[11px] font-mono text-[var(--text-3)]">{r.outcome}</div>
        </div>
      ),
    },
    {
      key: "explanation",
      header: "Summary",
      render: (r: AuditRecordView) => (
        <div className="space-y-1 max-w-md">
          <ClampText text={r.explanation || "—"} lines={3} />
          {r.evidence_refs.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {r.evidence_refs.slice(0, 3).map((ref) => (
                <span
                  key={ref}
                  className="text-[11px] font-mono px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-2)] text-[var(--text-2)]"
                >
                  {ref}
                </span>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "hash",
      header: "Hash",
      render: (r: AuditRecordView) => (
        <div className="text-[11px] font-mono text-[var(--text-3)]">
          {r.entry_hash ? truncateHash(r.entry_hash, 12) : "—"}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Logs"
        subtitle="Search tamper-evident security records and trace every step of a request."
        actions={
          <div className="flex items-center gap-2">
            {integrityBadge}
            <Button
              variant="primary"
              size="sm"
              loading={loading}
              loadingText="Refreshing…"
              disabled={backendDisabled}
              onClick={() => void fetchLogs(page)}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh Logs
            </Button>
          </div>
        }
      />

      {/* Max 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Visible Records" value={auditData ? filteredItems.length : "Unavailable"} subtitle="After active filters" />
        <MetricCard label="Total Logged" value={auditData ? auditData.total : "Unavailable"} subtitle="Server audit trail" />
        <MetricCard
          label="Chain Integrity"
          value={auditData ? (auditData.chain_valid ? "Verified" : "Violation") : "Unavailable"}
          subtitle="SHA-256 hash links"
        />
        <MetricCard label="Page" value={auditData ? `${auditData.page}` : "Unavailable"} subtitle="10 rows per page" />
      </div>

      {/* Filters Row (Advanced filters collapsed by default) */}
      <Card title="Filter Logs">
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <Input
                label="Search Text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search request ID, decision, explanation, or hash..."
                leftIcon={<Search className="w-3.5 h-3.5" />}
              />
            </div>
            <Select
              label="Event Type"
              value={eventType}
              onChange={(e) => {
                setEventType(e.target.value);
                setPage(1);
              }}
              options={[
                { label: "All Categories", value: "" },
                { label: "VERIFICATION", value: "VERIFICATION" },
                { label: "G1_ANALYSIS", value: "G1_ANALYSIS" },
                { label: "G2_MSD_ANALYSIS", value: "G2_MSD_ANALYSIS" },
                { label: "G3_VERIFICATION", value: "G3_VERIFICATION" },
                { label: "PIPELINE_EXECUTION", value: "PIPELINE_EXECUTION" },
                { label: "CONFIG_UPDATE", value: "CONFIG_UPDATE" },
              ]}
            />
          </div>

          <CollapsibleSection title="Advanced filters (stage, request ID, date range)">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                label="Component"
                value={component}
                onChange={(e) => {
                  setComponent(e.target.value);
                  setPage(1);
                }}
                placeholder="g1_guardrail, g2_msd..."
              />
              <Input
                label="Request ID"
                value={requestId}
                onChange={(e) => {
                  setRequestId(e.target.value);
                  setPage(1);
                }}
                placeholder="Exact request_id"
              />
              <Input
                label="From Date"
                type="datetime-local"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <Input
                label="To Date"
                type="datetime-local"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </CollapsibleSection>
        </div>
      </Card>

      {error && <ErrorState title="Audit Query Error" message={error} onRetry={() => void fetchLogs(page)} />}

      <Card
        title="Audit Event Ledger"
        subtitle="Click any row to trace its request, or expand to inspect SHA-256 hashes and raw JSON."
        refreshing={loading && Boolean(auditData)}
        actions={
          <Button
            variant="secondary"
            size="xs"
            onClick={() => setSortAsc((s) => !s)}
            icon={<ArrowUpDown className="w-3 h-3" />}
          >
            {sortAsc ? "Oldest first" : "Newest first"}
          </Button>
        }
      >
        {loading && !auditData ? (
          <DataTable
            columns={columns}
            data={[]}
            rowKey={(r) => `${r.seq}-${r.entry_hash}`}
            loading
          />
        ) : !auditData ? (
          <EmptyState
            title="Audit Records Unavailable"
            description="Connect to the backend API to browse audit logs."
          />
        ) : (
          <div className="space-y-3">
            <DataTable
              columns={columns}
              data={filteredItems.slice(0, pageSize)}
              rowKey={(r) => `${r.seq}-${r.entry_hash}`}
              onRowClick={(r) => setTraceRequestId(r.request_id)}
              loading={loading}
              renderExpandedRow={(r) => (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[12px] font-mono">
                    <div>
                      <strong>Entry Hash:</strong> {r.entry_hash || "Unavailable"}
                    </div>
                    <div>
                      <strong>Prev Hash:</strong> {r.prev_hash || "Unavailable"}
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => setTraceRequestId(r.request_id)}
                      icon={<GitCommitHorizontal className="w-3 h-3" />}
                    >
                      Trace Request ({r.request_id})
                    </Button>
                  </div>
                  <CollapsibleSection title="Show raw JSON" defaultOpen={false}>
                    <JsonViewer data={r} title={`Event #${r.seq} JSON`} maxHeightClass="max-h-60" />
                  </CollapsibleSection>
                </div>
              )}
              emptyState={
                <EmptyState
                  title="No Matching Audit Records"
                  description="Adjust your filters or run a check in the Security Playground."
                />
              }
            />
            <Pagination
              page={auditData.page}
              pageSize={pageSize}
              total={auditData.total}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>

      <SideDrawer
        open={Boolean(traceRequestId)}
        onClose={() => setTraceRequestId(null)}
        title={traceRequestId ? `Request Trace: ${traceRequestId}` : ""}
        subtitle={`${traceItems.length} event(s) in current page`}
      >
        <div className="space-y-3">
          {traceItems.map((item) => (
            <div
              key={`${item.seq}-${item.entry_hash}`}
              className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-semibold">
                  #{item.seq} • {item.component} ({item.event_category})
                </span>
                <DecisionBadge label={item.decision} />
              </div>
              <ClampText text={item.explanation || item.outcome} lines={3} />
              <div className="text-[11px] font-mono text-[var(--text-3)]">
                {formatTimestamp(item.timestamp)} • hash:{truncateHash(item.entry_hash, 16)}
              </div>
            </div>
          ))}
        </div>
      </SideDrawer>
    </div>
  );
};
