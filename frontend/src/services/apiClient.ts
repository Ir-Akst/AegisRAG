import type {
  AuditQueryResponse,
  CandidateDocInput,
  ConfigSnapshotResponse,
  ConfigUpdateResponse,
  EvidenceIngestApiResponse,
  G1AnalyzeResponse,
  G2AnalyzeResponse,
  G3VerifyResponse,
  MonitoringMetricsResponse,
  PipelineExecuteResponse,
  RetrievalEvidenceResponse,
  SecurityScanApiResponse,
  SrmHealthEndpointResponse,
  StatusApiResponse,
  SystemHealthResponse,
  VerifyApiResponse,
} from "../types/api";

export class ApiError extends Error {
  status: number;
  code: string;
  details: string[];

  constructor(
    message: string,
    { status = 500, code = "API_ERROR", details = [] }: { status?: number; code?: string; details?: string[] } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiClientOptions {
  baseUrl?: string;
  getToken?: () => string;
  fetchImpl?: typeof fetch;
}

export class AegisRAGApiClient {
  private baseUrl: string;
  private getToken: () => string;
  private fetchImpl: typeof fetch;

  constructor({ baseUrl, getToken = () => "", fetchImpl }: ApiClientOptions = {}) {
    const envBase =
      typeof import.meta !== "undefined" && import.meta.env
        ? (import.meta.env.VITE_API_BASE_URL as string | undefined) || ""
        : "";
    this.baseUrl = (baseUrl ?? envBase).replace(/\/$/, "");
    this.getToken = getToken;
    this.fetchImpl = fetchImpl || globalThis.fetch.bind(globalThis);
  }

  async request<T>(
    path: string,
    { method = "GET", body, signal }: { method?: string; body?: unknown; signal?: AbortSignal } = {}
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const token = (this.getToken() || "").trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const opts: RequestInit = { method, headers, signal };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, opts);
    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok) {
      const errObj = (data && typeof data === "object" ? data : {}) as {
        error?: string;
        code?: string;
        details?: string[];
      };
      const msg = errObj.error || `HTTP ${res.status} calling ${path}`;
      throw new ApiError(msg, {
        status: res.status,
        code: errObj.code || `HTTP_${res.status}`,
        details: errObj.details || [],
      });
    }

    return data as T;
  }

  getHealth(): Promise<SystemHealthResponse> {
    return this.request<SystemHealthResponse>("/api/v1/health");
  }

  getStatus(): Promise<StatusApiResponse> {
    return this.request<StatusApiResponse>("/api/v1/status");
  }

  getSrmHealth(): Promise<SrmHealthEndpointResponse> {
    return this.request<SrmHealthEndpointResponse>("/api/v1/srm/health");
  }

  verify(
    query: string,
    {
      evidence = null,
      documents = null,
      answer = null,
      enableNeural = true,
      topK = 5,
      signal,
    }: {
      evidence?: string[] | null;
      documents?: CandidateDocInput[] | null;
      answer?: string | null;
      enableNeural?: boolean;
      topK?: number;
      signal?: AbortSignal;
    } = {}
  ): Promise<VerifyApiResponse> {
    const payload: Record<string, unknown> = {
      query,
      enable_neural: enableNeural,
      top_k: topK,
    };
    if (evidence && evidence.length) payload.evidence = evidence;
    if (documents && documents.length) payload.documents = documents;
    if (answer && answer.trim()) payload.answer = answer;
    return this.request<VerifyApiResponse>("/api/v1/verify", { method: "POST", body: payload, signal });
  }

  securityScan(
    query: string,
    { documents = null, topK = 5, signal }: { documents?: CandidateDocInput[] | null; topK?: number; signal?: AbortSignal } = {}
  ): Promise<SecurityScanApiResponse> {
    const payload: Record<string, unknown> = { query, top_k: topK };
    if (documents && documents.length) payload.documents = documents;
    return this.request<SecurityScanApiResponse>("/api/v1/security/scan", { method: "POST", body: payload, signal });
  }

  ingestEvidence(documents: CandidateDocInput[], signal?: AbortSignal): Promise<EvidenceIngestApiResponse> {
    return this.request<EvidenceIngestApiResponse>("/api/v1/evidence", {
      method: "POST",
      body: { documents },
      signal,
    });
  }

  analyzeG1(query: string, enableParaphrasing: boolean | null = null, signal?: AbortSignal): Promise<G1AnalyzeResponse> {
    const payload: Record<string, unknown> = { query };
    if (enableParaphrasing !== null) payload.enable_paraphrasing = enableParaphrasing;
    return this.request<G1AnalyzeResponse>("/api/v1/g1/analyze", { method: "POST", body: payload, signal });
  }

  analyzeG2(
    query: string,
    documents: CandidateDocInput[] | null = null,
    topK = 5,
    signal?: AbortSignal
  ): Promise<G2AnalyzeResponse> {
    const payload: Record<string, unknown> = { query, top_k: topK };
    if (documents && documents.length) payload.documents = documents;
    return this.request<G2AnalyzeResponse>("/api/v1/g2/analyze", { method: "POST", body: payload, signal });
  }

  verifyG3(
    query: string,
    answer: string,
    documents: CandidateDocInput[] | null = null,
    signal?: AbortSignal
  ): Promise<G3VerifyResponse> {
    const payload: Record<string, unknown> = { query, answer };
    if (documents && documents.length) payload.documents = documents;
    return this.request<G3VerifyResponse>("/api/v1/g3/verify", { method: "POST", body: payload, signal });
  }

  retrieveEvidence(query: string, topK = 5, signal?: AbortSignal): Promise<RetrievalEvidenceResponse> {
    return this.request<RetrievalEvidenceResponse>("/api/v1/evidence/retrieve", {
      method: "POST",
      body: { query, top_k: topK },
      signal,
    });
  }

  executePipeline(query: string, topK = 5, signal?: AbortSignal): Promise<PipelineExecuteResponse> {
    return this.request<PipelineExecuteResponse>("/api/v1/pipeline/execute", {
      method: "POST",
      body: { query, top_k: topK },
      signal,
    });
  }

  getMonitoring(): Promise<MonitoringMetricsResponse> {
    return this.request<MonitoringMetricsResponse>("/api/v1/monitoring/metrics");
  }

  getConfig(): Promise<ConfigSnapshotResponse> {
    return this.request<ConfigSnapshotResponse>("/api/v1/config");
  }

  validateConfig(changes: Record<string, unknown>): Promise<ConfigUpdateResponse> {
    return this.request<ConfigUpdateResponse>("/api/v1/config/validate", {
      method: "POST",
      body: { changes, confirm: false },
    });
  }

  applyConfig(
    changes: Record<string, unknown>,
    confirm = false,
    actor = "aegisrag_operator"
  ): Promise<ConfigUpdateResponse> {
    return this.request<ConfigUpdateResponse>("/api/v1/config/apply", {
      method: "POST",
      body: { changes, confirm, actor },
    });
  }

  restoreConfig(confirm = false, actor = "aegisrag_operator"): Promise<ConfigUpdateResponse> {
    return this.request<ConfigUpdateResponse>("/api/v1/config/restore", {
      method: "POST",
      body: { confirm, actor },
    });
  }

  getAuditLogs({
    eventType = "",
    component = "",
    requestId = "",
    page = 1,
    pageSize = 25,
  }: {
    eventType?: string;
    component?: string;
    requestId?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<AuditQueryResponse> {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (eventType) params.set("event_type", eventType);
    if (component) params.set("component", component);
    if (requestId) params.set("request_id", requestId);
    return this.request<AuditQueryResponse>(`/api/v1/audit/logs?${params.toString()}`);
  }
}
