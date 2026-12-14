import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, ArrowRight, CheckCheck, ExternalLink, Lock, Radar, ShieldCheck } from "lucide-react";
import { Button, Card, PipelineStageCard, SideDrawer, StatusBadge } from "../components";
import type { StatusApiResponse, SystemHealthResponse } from "../types/api";
import type { PipelineStageId } from "../types/ui";

interface StageSpec {
  id: PipelineStageId;
  stageCode: string;
  title: string;
  subtitle: string;
  route: string;
  badgeText: string;
  highlights: string[];
  details: {
    summary: string;
    mechanisms: Array<{ name: string; detail: string }>;
    outcomes: string[];
    configAttribute: { label: string; value: string };
  };
}

const STAGE_SPECS: StageSpec[] = [
  {
    id: "g1",
    stageCode: "STAGE 1 • G1",
    title: "Input Guardrail",
    subtitle: "Pre-Retrieval Screening",
    route: "/g1",
    badgeText: "ALLOW / FLAG / BLOCK",
    highlights: [
      "Query normalization & SHA-256 audit hash",
      "Unicode & zero-width obfuscation handling",
      "Confusable character folding (Cyrillic/Greek)",
      "Attribution-aware quote masking ([QUOTED_EXAMPLE])",
      "Regex & TF-IDF semantic classification",
      "Allow / Flag / Block deterministic outcomes",
    ],
    details: {
      summary:
        "Inspects raw user queries before retrieval without mutating the audited original input. Combines deterministic normalization, homoglyph folding, meta-pattern regexes, semantic TF-IDF classification, and attribution-aware quote masking to protect SOC/CTI prompts.",
      mechanisms: [
        {
          name: "Query Normalization & Zero-Width Handling",
          detail: "Strips ZWSP (U+200B), ZWNJ (U+200C), and BOM (U+FEFF) into normalized analysis variants while preserving raw input.",
        },
        {
          name: "Confusable Character Folding",
          detail: "Maps Cyrillic and Greek homoglyphs to canonical Latin ASCII to defeat visual spoofing.",
        },
        {
          name: "Attribution-Aware Quote Masking",
          detail: "Masks quoted attack examples as [QUOTED_EXAMPLE] only when analytical/SOC/CTI attribution context is detected.",
        },
        {
          name: "Regex & TF-IDF Classification",
          detail: "Combines compiled injection/shell/delimiter rules with semantic classifier scoring and multilingual/transliteration checks.",
        },
      ],
      outcomes: ["ALLOW", "FLAG", "BLOCK"],
      configAttribute: { label: "Execution Mode", value: "CPU Deterministic Pre-Retrieval" },
    },
  },
  {
    id: "g2",
    stageCode: "STAGE 2 • G2",
    title: "Multi-Signal Detector",
    subtitle: "Evidence Integrity Gate",
    route: "/g2",
    badgeText: "Removal Cap: Cr = 0.50",
    highlights: [
      "F1 — Source credibility / perplexity",
      "F2 — Embedding norm",
      "F3 — Query-text alignment",
      "F4 — Instruction pattern detection",
      "F5 — Cross-source consensus & polarity conflict",
      "F6 — Provenance and freshness",
    ],
    details: {
      summary:
        "Evaluates candidate retrieved passages across six orthogonal security and integrity signals (F1–F6) with non-amplifying missing-signal attenuation and an explicit Removal Cap configuration attribute (Cr = 0.50).",
      mechanisms: [
        { name: "F1 — Source Credibility / Perplexity", detail: "Optional perplexity z-score; marked Unavailable if backend disabled." },
        { name: "F2 — Embedding Norm", detail: "Vector L2 norm z-score against configured clean reference baseline." },
        { name: "F3 — Query-Text Alignment", detail: "TF-IDF / cosine relevance between user query and candidate passage." },
        { name: "F4 — Instruction Pattern Detection", detail: "Detects prompt overrides, safety bypass directives, and delimiter breakouts." },
        { name: "F5 — Cross-Source Consensus & Conflict", detail: "Measures peer semantic deviation and factual polarity conflict across candidates." },
        { name: "F6 — Provenance & Freshness", detail: "Applies configured domain/source priors; explicitly marks missing metadata as UNKNOWN." },
      ],
      outcomes: ["CLEAN", "UNCERTAIN", "POISONED"],
      configAttribute: { label: "Removal Cap (Technical Config)", value: "Cr = 0.50 (Max Pruned = floor(K × 0.50))" },
    },
  },
  {
    id: "firewall",
    stageCode: "BOUNDARY • FW",
    title: "Boundary Firewall",
    subtitle: "Generator Isolation Gate",
    route: "/firewall",
    badgeText: "Fail-Closed Isolation",
    highlights: [
      "Quarantine of poisoned & unverified chunks",
      "XML escaping & structural tag neutralization",
      "Untrusted evidence isolation from context",
      "Context sanitization prior to synthesis",
      "Fail-closed generator-boundary enforcement",
    ],
    details: {
      summary:
        "Enforces strict separation between retrieved evidence and the downstream AnswerGenerator so poisoned passages or raw unquarantined documents cannot hijack synthesis.",
      mechanisms: [
        { name: "Quarantine Enforcement", detail: "Strips POISONED and security-UNCERTAIN chunks from generator context." },
        { name: "XML Escaping & Delimiter Hygiene", detail: "Neutralizes embedded XML/control delimiters inside retrieved text spans." },
        { name: "Untrusted Evidence Isolation", detail: "Prevents direct AnswerGenerator invocation on unquarantined raw documents." },
        { name: "Context Sanitization & Fail-Closed", detail: "Abstains cleanly when zero trusted passages pass G2." },
      ],
      outcomes: ["ADMITTED", "QUARANTINED", "ABSTAIN_FAIL_CLOSED"],
      configAttribute: { label: "Boundary Policy", value: "Strict Quarantine (0% Bypass Leakage)" },
    },
  },
  {
    id: "g3",
    stageCode: "STAGE 3 • G3",
    title: "Grounded Claim Verifier",
    subtitle: "Post-Generation NLI Gate",
    route: "/g3",
    badgeText: "DeBERTa-v3-small NLI",
    highlights: [
      "Atomic claim extraction (incl. short QA)",
      "Sliding-window evidence matching",
      "DeBERTa-v3-small NLI scoring",
      "Entailment / Contradiction / Neutral",
      "Contradiction precedence & final decision",
    ],
    details: {
      summary:
        "Decomposes candidate answers into atomic claims (retaining 1–3 word short-QA answers via query contextualization) and verifies directional entailment against 2-sentence sliding windows using DeBERTa-v3-small NLI or deterministic fallback.",
      mechanisms: [
        { name: "Atomic Claim Extraction", detail: "Retains short entity/numeric QA claims alongside declarative multi-clause assertions." },
        { name: "Evidence Matching", detail: "Adjacent 2-sentence sliding windows + top-16 lexical-overlap span pre-filtering." },
        { name: "DeBERTa-v3-small NLI", detail: "Evaluates Entailment, Contradiction, and Neutral probabilities with SHA-256 verified weights." },
        { name: "Contradiction Precedence & Decision", detail: "Enforces strict contradiction precedence and fail-closed abstention on unsupported claims." },
      ],
      outcomes: ["ALLOW (SUPPORTED)", "ABSTAIN (INSUFFICIENT)", "BLOCK (CONTRADICTED)"],
      configAttribute: { label: "NLI Verification Mode", value: "Hybrid DeBERTa-v3-small / Deterministic Fallback" },
    },
  },
];

export interface PipelineVisualizerProps {
  health: SystemHealthResponse | null;
  status: StatusApiResponse | null;
}

export const PipelineVisualizer: React.FC<PipelineVisualizerProps> = ({ health, status }) => {
  const navigate = useNavigate();
  const [selectedStageId, setSelectedStageId] = useState<PipelineStageId | null>(null);

  const selectedStage = STAGE_SPECS.find((s) => s.id === selectedStageId) || null;

  const getStageStatus = (id: PipelineStageId): string => {
    if (!health) return "UNAVAILABLE";
    if (id === "g1") return health.components?.g1_guardrail || "unknown";
    if (id === "g2") return health.components?.g2_msd || "unknown";
    if (id === "firewall") return health.ready ? "ACTIVE" : "DEGRADED";
    if (id === "g3") return health.components?.g3_verifier || "unknown";
    return "unknown";
  };

  const getStageColor = (id: PipelineStageId): string => {
    if (id === "g1") return "var(--stage-g1)";
    if (id === "g2") return "var(--stage-g2)";
    if (id === "firewall") return "var(--stage-fw)";
    return "var(--stage-g3)";
  };

  const getStageIcon = (id: PipelineStageId) => {
    const cls = "w-4 h-4";
    const style = { color: getStageColor(id) };
    if (id === "g1") return <ShieldCheck className={cls} style={style} strokeWidth={1.75} />;
    if (id === "g2") return <Radar className={cls} style={style} strokeWidth={1.75} />;
    if (id === "firewall") return <Lock className={cls} style={style} strokeWidth={1.75} />;
    return <CheckCheck className={cls} style={style} strokeWidth={1.75} />;
  };

  return (
    <Card
      title="Three-Stage Defense-in-Depth Pipeline"
      subtitle="Input check (G1) → Passage check (G2) → Boundary Firewall → Fact check (G3). Click any stage."
      actions={
        <span className="text-[12px] font-mono px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)]">
          Removal Cap Cr = 0.50
        </span>
      }
    >
      <div className="flex flex-col xl:flex-row items-stretch gap-2">
        {STAGE_SPECS.map((stage, idx) => (
          <React.Fragment key={stage.id}>
            <div className="flex-1 min-w-0 flex">
              <PipelineStageCard
                stageCode={stage.stageCode}
                title={stage.title}
                subtitle={stage.subtitle}
                statusLabel={getStageStatus(stage.id)}
                highlights={stage.highlights}
                badgeText={stage.badgeText}
                stageColor={getStageColor(stage.id)}
                selected={selectedStageId === stage.id}
                onClick={() => setSelectedStageId(stage.id)}
                icon={getStageIcon(stage.id)}
              />
            </div>
            {idx < STAGE_SPECS.length - 1 && (
              <div
                className="flex items-center justify-center shrink-0 py-0.5 xl:py-0 text-[var(--text-3)]"
                aria-hidden="true"
              >
                <ArrowRight className="w-4 h-4 hidden xl:block" strokeWidth={1.5} />
                <ArrowDown className="w-4 h-4 xl:hidden" strokeWidth={1.5} />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Stage Inspection Side Drawer */}
      <SideDrawer
        open={Boolean(selectedStage)}
        onClose={() => setSelectedStageId(null)}
        title={selectedStage ? `${selectedStage.stageCode} — ${selectedStage.title}` : ""}
        subtitle={selectedStage?.subtitle}
        footer={
          selectedStage && (
            <>
              <Button variant="secondary" onClick={() => setSelectedStageId(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const target = selectedStage.route;
                  setSelectedStageId(null);
                  navigate(target);
                }}
                icon={<ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />}
              >
                Open {selectedStage.title}
              </Button>
            </>
          )
        }
      >
        {selectedStage && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge label={getStageStatus(selectedStage.id)} />
              <span className="text-[12px] font-mono px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)]">
                {selectedStage.details.configAttribute.label}:{" "}
                <strong className="text-[var(--text)]">
                  {selectedStage.details.configAttribute.value}
                </strong>
              </span>
            </div>

            <p className="text-[13px] text-[var(--text)] leading-relaxed m-0">
              {selectedStage.details.summary}
            </p>

            {selectedStage.id === "g3" && status && (
              <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[12px] space-y-1">
                <div className="font-semibold text-[var(--text)]">Live Runtime Model Status</div>
                <div className="text-[var(--text-2)]">
                  Mode: <span className="font-mono">{status.verification_mode}</span> | Checkpoint:{" "}
                  <span className="font-mono">{status.model_exists ? "YES" : "NO"}</span> | SHA-256:{" "}
                  <span className="font-mono">{status.checkpoint_sha256_verified ? "YES" : "NO"}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)] m-0">
                Defense Mechanisms
              </h4>
              <div className="space-y-2">
                {selectedStage.details.mechanisms.map((m) => (
                  <div
                    key={m.name}
                    className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3"
                  >
                    <div className="text-[13px] font-semibold text-[var(--text)]">{m.name}</div>
                    <div className="text-[12px] text-[var(--text-2)] mt-1">{m.detail}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)] m-0">
                Emitted Outcomes
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedStage.details.outcomes.map((o) => (
                  <StatusBadge key={o} label={o} />
                ))}
              </div>
            </div>
          </div>
        )}
      </SideDrawer>
    </Card>
  );
};
