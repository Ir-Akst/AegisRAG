import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  BrainCircuit,
  CheckCheck,
  Database,
  FileSearch,
  FlaskConical,
  LayoutDashboard,
  Lock,
  Radar,
  ScrollText,
  Settings2,
  ShieldCheck,
} from "lucide-react";

export interface NavItemConfig {
  id: string;
  path: string;
  label: string;
  shortLabel: string;
  section: string;
  description: string;
  icon: LucideIcon;
  stageColor?: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: "overview",
    path: "/",
    label: "Overview",
    shortLabel: "Security Overview",
    section: "Command & Testing",
    description: "Monitor your RAG security pipeline, evidence integrity, and verification activity.",
    icon: LayoutDashboard,
  },
  {
    id: "playground",
    path: "/playground",
    label: "Security Playground",
    shortLabel: "Security Playground",
    section: "Command & Testing",
    description: "Execute unified end-to-end verification, security pre-scans, and full pipeline runs.",
    icon: FlaskConical,
  },
  {
    id: "g1",
    path: "/g1",
    label: "G1 — Input Guardrail",
    shortLabel: "G1 Input Guardrail",
    section: "Defense Pipeline",
    description: "Checks your prompt for hidden instructions or trick characters before searching.",
    icon: ShieldCheck,
    stageColor: "var(--stage-g1)",
  },
  {
    id: "g2",
    path: "/g2",
    label: "G2 — Multi-Signal Detection",
    shortLabel: "G2 Multi-Signal Detector",
    section: "Defense Pipeline",
    description: "Checks each retrieved passage for poisoning and keeps only trustworthy ones.",
    icon: Radar,
    stageColor: "var(--stage-g2)",
  },
  {
    id: "firewall",
    path: "/firewall",
    label: "Boundary Firewall",
    shortLabel: "Boundary Firewall",
    section: "Defense Pipeline",
    description: "Separates trusted evidence from untrusted text and escapes unsafe tags.",
    icon: Lock,
    stageColor: "var(--stage-fw)",
  },
  {
    id: "g3",
    path: "/g3",
    label: "G3 — Claim Verification",
    shortLabel: "G3 Claim Verifier",
    section: "Defense Pipeline",
    description: "Breaks an answer into individual facts and checks each against the evidence.",
    icon: CheckCheck,
    stageColor: "var(--stage-g3)",
  },
  {
    id: "evidence",
    path: "/evidence",
    label: "Evidence & Corpus",
    shortLabel: "Evidence & Corpus",
    section: "Knowledge & Reasoning",
    description: "Ingest structured evidence documents with provenance and metadata into the active corpus.",
    icon: Database,
  },
  {
    id: "retrieval",
    path: "/retrieval",
    label: "Retrieval Explorer",
    shortLabel: "Retrieval Explorer",
    section: "Knowledge & Reasoning",
    description: "Inspect trust-aware TF-IDF and lexical retrieval rankings over the active corpus.",
    icon: FileSearch,
  },
  {
    id: "srm",
    path: "/srm",
    label: "SRM / Reasoning",
    shortLabel: "SRM / Reasoning",
    section: "Knowledge & Reasoning",
    description: "Inspect Small Reasoning Model backend health, checkpoint integrity, and fallback status.",
    icon: BrainCircuit,
  },
  {
    id: "monitoring",
    path: "/monitoring",
    label: "Monitoring",
    shortLabel: "Runtime Monitoring",
    section: "Operations & Governance",
    description: "Live process telemetry, throughput, latency percentiles, and component decision counters.",
    icon: Activity,
  },
  {
    id: "benchmarks",
    path: "/benchmarks",
    label: "Benchmarks",
    shortLabel: "Benchmarks & Ablations",
    section: "Operations & Governance",
    description: "Static evaluation baselines, HaluEval/RAGTruth results, and Sybil Frontier analysis.",
    icon: BarChart3,
  },
  {
    id: "audit",
    path: "/audit",
    label: "Audit Logs",
    shortLabel: "Audit Logs",
    section: "Operations & Governance",
    description: "Tamper-evident SHA-256 hash-chained audit trail across G1, G2, G3, and configuration.",
    icon: ScrollText,
  },
  {
    id: "configuration",
    path: "/configuration",
    label: "Configuration",
    shortLabel: "Configuration",
    section: "Operations & Governance",
    description: "Validated runtime parameter management with diff confirmation and immutable invariants.",
    icon: Settings2,
  },
];

export const NAV_SECTIONS = [
  "Command & Testing",
  "Defense Pipeline",
  "Knowledge & Reasoning",
  "Operations & Governance",
] as const;

export function findNavByPath(pathname: string): NavItemConfig {
  const exact = NAV_ITEMS.find((item) => item.path === pathname);
  if (exact) return exact;
  return NAV_ITEMS[0];
}
