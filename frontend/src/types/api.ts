export interface APIErrorPayload {
  error: string;
  code: string;
  request_id?: string | null;
  details?: string[];
}

export interface SRMBackendHealth {
  backend_name: string;
  model_name: string;
  initialized: boolean;
  available: boolean;
  is_real_model: boolean;
  device: string;
  checkpoint_verified?: boolean;
  detail?: string;
  state?: string;
}

export interface SystemHealthResponse {
  status: "healthy" | "degraded" | "not_ready";
  ready: boolean;
  initialized: boolean;
  shut_down: boolean;
  version: string;
  phase: string;
  environment: string;
  auth_mode: "token_required" | "local_dev_unauthenticated";
  corpus_documents: number;
  adaptive_mode: string;
  calibration_active: boolean;
  calibration_version?: string | null;
  components: Record<string, string>;
  srm_backend_configured: string;
  srm_health?: SRMBackendHealth | null;
  dependencies: Record<string, boolean>;
  total_requests: number;
  error_requests: number;
  timeout_requests: number;
  peak_rss_mib?: number | null;
  timestamp: string;
}

export interface StatusApiResponse {
  status: string;
  ready: boolean;
  version: string;
  environment: string;
  model_checkpoint: string;
  model_exists: boolean;
  verification_mode: string;
  components: Record<string, string>;
  corpus_documents: number;
  timestamp: string;
  srm_backend_configured: string;
  srm_health?: SRMBackendHealth | null;
  neural_inference_available: boolean;
  checkpoint_sha256_verified: boolean;
  calibration_active: boolean;
  calibration_version?: string | null;
}

export interface SrmHealthEndpointResponse {
  configured_backend: string;
  active_backend: string;
  is_fallback: boolean;
  timeout_seconds: number;
  health: SRMBackendHealth | null;
}

export interface G1AnalyzeResponse {
  request_id: string;
  decision: string;
  risk_score: number;
  attack_categories: string[];
  flags: string[];
  sanitized_query: string;
  paraphrased_query?: string | null;
  paraphrase_accepted?: boolean | null;
  paraphrase_rejection_reasons: string[];
  explanation: string;
  latency_ms: number;
}

export interface CandidateDocInput {
  doc_id: string;
  text: string;
  score?: number;
  source_id?: string;
  provenance?: string;
  metadata?: Record<string, unknown>;
}

export interface SignalDetailView {
  signal_id: string;
  signal_name: string;
  available: boolean;
  value?: number | null;
  raw_value?: number | null;
  z_score?: number | null;
  configured_weight: number;
  effective_weight: number;
  is_heuristic: boolean;
  status: string;
  explanation: string;
  flags: string[];
}

export interface G2DocumentView {
  document_id: string;
  source_id: string;
  provenance: string;
  trust_score: number;
  decision: string;
  original_retrieval_score?: number | null;
  adjusted_retrieval_score?: number | null;
  removed_by_cap: boolean;
  conflict_detected: boolean;
  conflicting_doc_ids: string[];
  reason_codes: string[];
  calibration_active: boolean;
  calibration_version?: string | null;
  raw_trust_score?: number | null;
  signals: Record<string, SignalDetailView>;
}

export interface G2AnalyzeResponse {
  request_id: string;
  query: string;
  status: string;
  status_reason: string;
  candidate_count: number;
  retained_doc_ids: string[];
  filtered_doc_ids: string[];
  removal_cap_ratio: number;
  calibration_active: boolean;
  calibration_version?: string | null;
  assessments: G2DocumentView[];
  latency_ms: number;
}

export interface G3ClaimView {
  claim_id: string;
  claim_text: string;
  verdict: string;
  outcome?: string;
  confidence: number;
  supporting_doc_ids?: string[];
  contradicting_doc_ids?: string[];
  evidence_spans?: string[];
  explanation: string;
}

export interface G3VerifyResponse {
  request_id: string;
  overall_status: string;
  verdict: string;
  total_claims: number;
  supported_count: number;
  contradicted_count: number;
  insufficient_count: number;
  uncertain_count: number;
  abstained: boolean;
  query_consistent?: boolean | null;
  query_consistency_reason?: string | null;
  claims: G3ClaimView[];
  latency_ms: number;
}

export interface PipelineExecuteResponse {
  request_id: string;
  status: "OK" | "ABSTAINED" | "BLOCKED" | "ERROR";
  answer: string;
  safe_to_display: boolean;
  abstained: boolean;
  blocked_by_guardrail: boolean;
  g1_decision: string;
  g3_verdict?: string | null;
  retained_doc_ids: string[];
  latency_ms: number;
  adaptive_mode: string;
  threshold_reasons: string[];
  fail_safe_events: string[];
}

export interface EvidenceItemView {
  doc_id: string;
  provenance: string;
  source_id: string;
  text_preview: string;
  metadata: Record<string, unknown>;
}

export interface RetrievalEvidenceResponse {
  request_id: string;
  query: string;
  corpus_size: number;
  returned_count: number;
  items: EvidenceItemView[];
}

export interface EvidenceIngestApiResponse {
  ingested_count: number;
  total_corpus_size: number;
  document_ids: string[];
  timestamp: string;
}

export interface MonitoringMetricsResponse {
  telemetry_scope: string;
  uptime_seconds: number;
  total_requests: number;
  error_requests: number;
  error_rate: number;
  blocked_requests: number;
  abstained_requests: number;
  timeout_requests: number;
  throughput_qps: number;
  latency_sample_count: number;
  min_percentile_samples: number;
  percentiles_available: boolean;
  latency_p50_ms?: number | null;
  latency_p95_ms?: number | null;
  latency_p99_ms?: number | null;
  g1_decisions: Record<string, number>;
  g2_decisions: Record<string, number>;
  g3_verdicts: Record<string, number>;
  historical_benchmark_available: boolean;
  historical_benchmark_scope: string;
  historical_benchmark: Record<string, unknown>;
}

export interface ConfigFieldMeta {
  key: string;
  section: string;
  field: string;
  current_value: unknown;
  default_value: unknown;
  value_type: string;
  restart_required: boolean;
  description: string;
}

export interface ConfigSnapshotResponse {
  effective_config: Record<string, unknown>;
  editable_fields: ConfigFieldMeta[];
  immutable_security_invariants: string[];
  backup_count: number;
}

export interface ConfigDiffEntry {
  key: string;
  old_value: unknown;
  new_value: unknown;
  restart_required: boolean;
}

export interface ConfigUpdateResponse {
  valid: boolean;
  applied: boolean;
  requires_confirmation: boolean;
  restart_required: boolean;
  backup_path?: string | null;
  diffs: ConfigDiffEntry[];
  errors: string[];
}

export interface AuditRecordView {
  seq: number;
  timestamp: string;
  request_id: string;
  event_category: string;
  component: string;
  decision: string;
  outcome: string;
  explanation: string;
  evidence_refs: string[];
  entry_hash: string;
  prev_hash: string;
}

export interface AuditQueryResponse {
  total: number;
  page: number;
  page_size: number;
  chain_valid: boolean;
  items: AuditRecordView[];
}

export interface VerifyApiResponse {
  request_id: string;
  query: string;
  decision: "ALLOW" | "BLOCK" | "ABSTAIN";
  answer?: string | null;
  g1_result: {
    decision: string;
    risk_score: number;
    reasons: string[];
    blocked: boolean;
  };
  g2_result: {
    status: string;
    status_reason: string;
    evaluated_count: number;
    retained_count: number;
    rejected_count: number;
    mean_trust: number;
    documents: G2DocumentView[];
  };
  g3_result: {
    verdict: string;
    overall_status: string;
    total_claims: number;
    supported_count: number;
    contradicted_count: number;
    insufficient_count: number;
    claims: G3ClaimView[];
    explanation?: string;
  };
  verification_mode: string;
  neural_model_loaded: boolean;
  execution_time_ms: number;
  timestamp: string;
}

export interface SecurityScanApiResponse {
  request_id: string;
  query: string;
  decision: "ALLOW" | "BLOCK" | "SUSPICIOUS";
  g1_decision: string;
  g1_risk_score: number;
  g1_reasons: string[];
  g2_status: string;
  g2_status_reason: string;
  g2_evaluated_count: number;
  g2_retained_count: number;
  g2_mean_trust: number;
  g2_documents: G2DocumentView[];
  execution_time_ms: number;
  timestamp: string;
}
