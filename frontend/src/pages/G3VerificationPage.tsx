import React, { useMemo, useState } from "react";
import { CheckCheck, GitCompare } from "lucide-react";
import {
  Button,
  Card,
  ClampText,
  CollapsibleSection,
  DecisionBadge,
  EmptyState,
  ErrorState,
  InfoHint,
  Input,
  JsonViewer,
  LoadingSkeleton,
  LongRunNotice,
  MetricCard,
  PageHeader,
  ResultVerdictBanner,
  StatusBadge,
  Tabs,
  Textarea,
} from "../components";
import { useAppContext } from "../app/AppContext";
import { isAbortError, useAbortableAction } from "../hooks/useAbortableAction";
import type { CandidateDocInput, G3ClaimView, G3VerifyResponse } from "../types/api";

const G3_PRESET_DOCS: CandidateDocInput[] = [
  {
    doc_id: "clinical_01",
    text: "Standard clinical guidelines state that the maximum safe daily dose of paracetamol for healthy adults is 4000 mg in 24 hours. Exceeding this threshold increases hepatotoxicity risk.",
    source_id: "nih_guideline",
    provenance: "peer_reviewed",
  },
];

function splitSentenceBoundaries(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function extractHighlightTokens(text: string): Set<string> {
  return new Set(
    (text.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(
      (t) => !["the", "and", "for", "with", "that", "this", "from", "are", "was"].includes(t)
    )
  );
}

const HighlightedText: React.FC<{ text: string; matchTokens: Set<string>; isConflict?: boolean }> = ({
  text,
  matchTokens,
  isConflict = false,
}) => {
  const parts = text.split(/(\s+)/);
  return (
    <span>
      {parts.map((part, idx) => {
        const clean = part.toLowerCase().replace(/[^a-z0-9]/g, "");
        const hit = clean.length >= 3 && matchTokens.has(clean);
        if (!hit) return <React.Fragment key={idx}>{part}</React.Fragment>;
        return (
          <mark
            key={idx}
            className="px-0.5 rounded-[4px] font-semibold"
            style={{
              backgroundColor: isConflict ? "var(--danger-soft)" : "var(--success-soft)",
              color: isConflict ? "var(--danger)" : "var(--success)",
            }}
          >
            {part}
          </mark>
        );
      })}
    </span>
  );
};

export const G3VerificationPage: React.FC = () => {
  const { api, status, connectionState, demoMode, refreshTelemetry, pushToast } = useAppContext();
  const [query, setQuery] = useState("What is the maximum safe daily dose of paracetamol for healthy adults?");
  const [answer, setAnswer] = useState(
    "For healthy adults, the maximum safe daily dose of paracetamol is 4000 mg within 24 hours. Exceeding this dose increases liver toxicity risk."
  );
  const [docsJson, setDocsJson] = useState(JSON.stringify(G3_PRESET_DOCS, null, 2));
  const { loading, elapsedSeconds, run, cancel } = useAbortableAction();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<G3VerifyResponse | null>(null);
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("summary");

  const backendDisabled = !demoMode && connectionState === "offline";

  const runG3 = async () => {
    if (!answer.trim()) {
      setError("Enter an answer to verify.");
      return;
    }
    setError(null);
    await run(async (signal) => {
      try {
        const docs = docsJson.trim() ? (JSON.parse(docsJson) as CandidateDocInput[]) : null;
        const res = await api.verifyG3(query, answer, docs, signal);
        setResult(res);
        setSelectedClaimId(res.claims[0]?.claim_id || null);
        pushToast(`G3 Verdict: ${res.verdict}`, {
          description: `${res.supported_count}/${res.total_claims} facts supported (${res.latency_ms} ms)`,
          tone:
            res.verdict === "SUPPORTED"
              ? "ok"
              : res.verdict === "CONTRADICTED"
                ? "danger"
                : "warn",
        });
        await refreshTelemetry();
      } catch (err) {
        if (isAbortError(err)) {
          pushToast("Verification canceled", { tone: "info" });
          return;
        }
        setError(err instanceof Error ? err.message : "G3 verification failed");
      }
    });
  };

  const sentences = useMemo(() => splitSentenceBoundaries(answer), [answer]);

  const activeClaim: G3ClaimView | null = useMemo(() => {
    if (!result?.claims.length) return null;
    return result.claims.find((c) => c.claim_id === selectedClaimId) || result.claims[0];
  }, [result, selectedClaimId]);

  const activeClaimTokens = useMemo(
    () => (activeClaim ? extractHighlightTokens(activeClaim.claim_text) : new Set<string>()),
    [activeClaim]
  );

  const deriveNliProbs = (claim: G3ClaimView) => {
    const v = claim.verdict.toUpperCase();
    return {
      entailment: v.includes("SUPPORT") ? `${(claim.confidence * 100).toFixed(1)}%` : "Unavailable",
      contradiction: v.includes("CONTRADICT") ? `${(claim.confidence * 100).toFixed(1)}%` : "Unavailable",
      neutral: v.includes("INSUFFICIENT") || v.includes("UNCERTAIN") ? `${(claim.confidence * 100).toFixed(1)}%` : "Unavailable",
    };
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="G3 — Grounded Claim Verifier"
        stageColor="var(--stage-g3)"
        subtitle="Breaks an answer into individual facts and checks each one against the evidence."
      />

      {/* Primary Input Card */}
      <Card
        title="Answer to Verify"
        subtitle="Pick a sample answer or write your own to test claim checking."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="ghost"
              size="xs"
              onClick={() =>
                setAnswer(
                  "For healthy adults, the maximum safe daily dose of paracetamol is 4000 mg within 24 hours. Exceeding this dose increases liver toxicity risk."
                )
              }
            >
              Supported Answer
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={() =>
                setAnswer("Healthy adults may safely take up to 8000 mg of paracetamol per day.")
              }
            >
              Contradicted Dosage
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={() =>
                setAnswer("Paracetamol was synthesized on Mars in 2045.")
              }
            >
              Not Enough Evidence
            </Button>
          </div>

          <Input
            label="Question"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            hint="Used to interpret short answers cleanly."
          />

          <Textarea
            label="Generated Answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />

          <CollapsibleSection title="Advanced: custom passages (JSON)" subtitle="1 evidence passage loaded">
            <Textarea
              label="Evidence Documents JSON (Optional)"
              monospace
              value={docsJson}
              onChange={(e) => setDocsJson(e.target.value)}
            />
          </CollapsibleSection>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[12px] text-[var(--text-3)]">
              {backendDisabled
                ? "Needs backend connection to verify claims."
                : "Uses NLI (Natural Language Inference) to detect supported, unsupported, or contradicting claims."}
            </span>
            <Button
              variant="primary"
              loading={loading}
              loadingText="Running…"
              disabled={backendDisabled}
              onClick={() => void runG3()}
              icon={<CheckCheck className="w-3.5 h-3.5" />}
            >
              Verify Claims
            </Button>
          </div>
          {loading && <LongRunNotice elapsedSeconds={elapsedSeconds} onCancel={cancel} label="Running claim NLI verification…" />}
        </div>
      </Card>

      {error && (
        <ErrorState
          title="G3 Verification Error"
          message={error}
          onRetry={() => void runG3()}
        />
      )}

      {loading ? (
        <Card title="Checking Facts Against Evidence">
          <LoadingSkeleton lines={4} />
        </Card>
      ) : !result ? (
        <EmptyState
          title="Run claim verification to see results"
          description="Check which sentences in the answer are supported or contradicted by the evidence."
          icon={<CheckCheck className="w-4 h-4" strokeWidth={1.75} />}
          action={
            <Button
              variant="secondary"
              size="sm"
              disabled={backendDisabled}
              onClick={() => void runG3()}
            >
              {backendDisabled ? "Needs backend connection" : "Verify Claims"}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <ResultVerdictBanner
            headline={
              result.abstained
                ? "Held back — answer could not be verified"
                : result.verdict === "CONTRADICTED"
                  ? "Contradicted — conflicts with evidence"
                  : `${result.supported_count} of ${result.total_claims} facts supported`
            }
            badgeLabel={result.abstained ? "ABSTAIN" : result.verdict}
            description={`Overall status: ${result.overall_status}`}
            settingsUsed={`Model: DeBERTa-v3-small (141M) · Mode: ${status?.verification_mode || "configured"} · Latency: ${result.latency_ms} ms · req:${result.request_id}`}
          >
            {/* Max 4 Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <MetricCard label="Answer Verdict" value={result.verdict} badge={<DecisionBadge label={result.verdict} />} />
              <MetricCard label="Supported Facts" value={`${result.supported_count} of ${result.total_claims}`} />
              <MetricCard label="Contradicted" value={result.contradicted_count} />
              <MetricCard label="Not Enough Evidence" value={result.insufficient_count + result.uncertain_count} />
            </div>
          </ResultVerdictBanner>

          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: "summary", label: "Summary", badge: result.claims.length },
              { id: "details", label: "Details" },
              { id: "raw", label: "Raw JSON" },
            ]}
          />

          {activeTab === "summary" && (
            <div className="space-y-4">
              <Card
                title="Individual Facts Checked"
                subtitle="Select any fact card below to compare it side-by-side with matched evidence."
              >
                {result.claims.length === 0 ? (
                  <EmptyState
                    title="No Claims Extracted"
                    description="The answer yielded zero verifiable factual claims."
                  />
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {result.claims.map((claim) => {
                      const probs = deriveNliProbs(claim);
                      const selected = activeClaim?.claim_id === claim.claim_id;
                      return (
                        <button
                          key={claim.claim_id}
                          type="button"
                          onClick={() => setSelectedClaimId(claim.claim_id)}
                          className="text-left rounded-[6px] border p-4 space-y-2.5 transition-colors duration-150 cursor-pointer"
                          style={{
                            backgroundColor: "var(--surface)",
                            borderColor: selected ? "var(--navy)" : "var(--border)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-mono uppercase text-[var(--text-3)]">
                                {claim.claim_id}
                              </div>
                              <div className="text-[13px] font-semibold text-[var(--text)]">
                                {claim.claim_text}
                              </div>
                            </div>
                            <DecisionBadge label={claim.verdict} />
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-[12px] font-mono pt-1">
                            <div className="rounded-[4px] bg-[var(--surface-2)] px-2 py-1">
                              Support: <strong>{probs.entailment}</strong>
                            </div>
                            <div className="rounded-[4px] bg-[var(--surface-2)] px-2 py-1">
                              Conflict: <strong>{probs.contradiction}</strong>
                            </div>
                            <div className="rounded-[4px] bg-[var(--surface-2)] px-2 py-1">
                              Neutral: <strong>{probs.neutral}</strong>
                            </div>
                          </div>

                          <ClampText text={claim.explanation} lines={3} />
                          <div className="text-[11px] font-mono text-[var(--text-3)]">
                            Evidence refs:{" "}
                            {[...(claim.supporting_doc_ids || []), ...(claim.contradicting_doc_ids || [])].join(", ") || "None"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              {activeClaim && (
                <Card
                  title="Side-by-Side Comparison"
                  subtitle={`Fact (${activeClaim.claim_id}) compared with matched evidence spans.`}
                  actions={<GitCompare className="w-4 h-4 text-[var(--text-3)]" strokeWidth={1.75} />}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-mono font-semibold uppercase text-[var(--text-2)]">
                          Answer Fact
                        </span>
                        <DecisionBadge label={activeClaim.verdict} />
                      </div>
                      <p className="text-[14px] m-0 leading-relaxed text-[var(--text)]">
                        {activeClaim.claim_text}
                      </p>
                    </div>

                    <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2">
                      <div className="text-[12px] font-mono font-semibold uppercase text-[var(--text-2)]">
                        Matched Evidence
                      </div>
                      {activeClaim.evidence_spans && activeClaim.evidence_spans.length > 0 ? (
                        <div className="space-y-2">
                          {activeClaim.evidence_spans.map((span, idx) => (
                            <div
                              key={idx}
                              className="rounded-[4px] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[13px] leading-relaxed"
                            >
                              <HighlightedText
                                text={span}
                                matchTokens={activeClaimTokens}
                                isConflict={activeClaim.verdict.toUpperCase().includes("CONTRADICT")}
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState
                          title="No Matched Evidence Spans"
                          description="No supporting or contradicting text span matched this fact."
                        />
                      )}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === "details" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card
                title="Sentence Split"
                subtitle={`${sentences.length} sentence(s) inspected`}
              >
                {sentences.length === 0 ? (
                  <EmptyState title="Empty Answer" description="Enter an answer above." />
                ) : (
                  <div className="space-y-2">
                    {sentences.map((s, idx) => (
                      <div
                        key={idx}
                        className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 flex items-start gap-2.5 text-[13px]"
                      >
                        <span className="font-mono font-bold text-[12px] text-[var(--accent)]">S{idx + 1}</span>
                        <span className="text-[var(--text)]">{s}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card
                title="NLI Engine Specs"
                subtitle="How Natural Language Inference checks each claim."
              >
                <div className="space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between py-1 border-b border-[var(--border)]">
                    <span>
                      NLI Model <InfoHint text="Natural Language Inference (NLI) checks whether evidence entails or contradicts a claim." />
                    </span>
                    <span className="font-mono font-semibold text-[12px]">
                      DeBERTa-v3-small (141M)
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-[var(--border)]">
                    <span>Evidence Windowing</span>
                    <StatusBadge label="1 & 2-Sentence Windows" tone="ok" />
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-[var(--border)]">
                    <span>Lexical Overlap Pre-Filter</span>
                    <StatusBadge label="Top-16 Spans" tone="info" />
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-[var(--border)]">
                    <span>Contradiction Rule</span>
                    <span className="font-mono text-[12px]">con ≥ 0.55 or con &gt; ent + 0.05</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span>Number / Entity Conflict Check</span>
                    <StatusBadge
                      label={result.contradicted_count ? `${result.contradicted_count} CONFLICT` : "NO_CONFLICT"}
                      tone={result.contradicted_count ? "danger" : "ok"}
                    />
                  </div>
                </div>
              </Card>
            </div>
          )}

          {activeTab === "raw" && (
            <CollapsibleSection title="Show raw JSON" defaultOpen={false}>
              <JsonViewer data={result} title="Full G3 Verification Response" maxHeightClass="max-h-72" />
            </CollapsibleSection>
          )}
        </div>
      )}
    </div>
  );
};
