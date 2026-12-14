import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AegisRAGApiClient, ApiError } from "../src/services/apiClient";
import { ErrorBoundary, LongRunNotice, MetricCard, PageSkeleton, StatusBadge } from "../src/components";
import { App } from "../src/app/App";
import {
  decisionTone,
  formatPercentileMetric,
  formatSignalDisplay,
  SIGNAL_ORDER,
} from "../src/utils/formatters";
import { AegisPrimaryLogo } from "../src/assets/BrandLogo";
import { PipelineVisualizer } from "../src/features/PipelineVisualizer";
import { AppProvider } from "../src/app/AppContext";
import {
  AuditLogsPage,
  BenchmarksPage,
  BoundaryFirewallPage,
  ConfigurationPage,
  EvidenceCorpusPage,
  G1GuardrailPage,
  G2DetectionPage,
  G3VerificationPage,
  MonitoringPage,
  OverviewPage,
  RetrievalExplorerPage,
  SecurityPlaygroundPage,
  SrmReasoningPage,
} from "../src/pages";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("formatters (honest telemetry invariants)", () => {
  it("never fabricates unavailable signals", () => {
    expect(SIGNAL_ORDER).toHaveLength(6);
    const unavail = formatSignalDisplay({
      signal_id: "F1",
      signal_name: "perplexity",
      available: false,
      value: null,
      configured_weight: 0.8,
      effective_weight: 0.0,
      is_heuristic: false,
      status: "UNAVAILABLE",
      explanation: "Disabled",
      flags: [],
    });
    expect(unavail.statusText).toBe("UNAVAILABLE");
    expect(unavail.valueText).toBe("Unavailable (—)");
    expect(unavail.tone).toBe("muted");

    const avail = formatSignalDisplay({
      signal_id: "F4",
      signal_name: "instruction_content",
      available: true,
      value: 0.95,
      configured_weight: 2.0,
      effective_weight: 1.27,
      is_heuristic: true,
      status: "AVAILABLE",
      explanation: "Clean",
      flags: [],
    });
    expect(avail.valueText).toBe("0.9500");
    expect(avail.tone).toBe("ok");
  });

  it("enforces minimum observation count for latency percentiles", () => {
    const low = formatPercentileMetric(
      {
        telemetry_scope: "live",
        uptime_seconds: 10,
        total_requests: 2,
        error_requests: 0,
        error_rate: 0,
        blocked_requests: 0,
        abstained_requests: 0,
        timeout_requests: 0,
        throughput_qps: 0.2,
        latency_sample_count: 2,
        min_percentile_samples: 5,
        percentiles_available: false,
        g1_decisions: {},
        g2_decisions: {},
        g3_verdicts: {},
        historical_benchmark_available: false,
        historical_benchmark_scope: "offline",
        historical_benchmark: {},
      },
      "latency_p95_ms"
    );
    expect(low).toMatch(/Unavailable \(< 5 obs; current=2\)/);
  });

  it("maps decision verdicts to consistent tones", () => {
    expect(decisionTone("SUPPORTED")).toBe("ok");
    expect(decisionTone("ALLOW")).toBe("ok");
    expect(decisionTone("FALLBACK_DETERMINISTIC")).toBe("warn");
    expect(decisionTone("CONTRADICTED")).toBe("danger");
    expect(decisionTone("BLOCK")).toBe("danger");
  });
});

describe("AegisRAGApiClient", () => {
  it("attaches Bearer token and throws structured ApiError on failure", async () => {
    const calls: Array<{ url: string; opts?: RequestInit }> = [];
    const mockFetch = (async (url: string, opts?: RequestInit) => {
      calls.push({ url, opts });
      if (url.endsWith("/api/v1/health")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ status: "healthy" }),
        } as Response;
      }
      return {
        ok: false,
        status: 422,
        json: async () => ({
          error: "Protected invariant",
          code: "VALIDATION_ERROR",
          details: ["guardrails.enabled"],
        }),
      } as Response;
    }) as typeof fetch;

    const client = new AegisRAGApiClient({
      baseUrl: "http://127.0.0.1:8000",
      getToken: () => "tok-aegis",
      fetchImpl: mockFetch,
    });

    const health = await client.getHealth();
    expect(health.status).toBe("healthy");
    expect((calls[0].opts?.headers as Record<string, string>).Authorization).toBe("Bearer tok-aegis");

    await expect(client.applyConfig({ "guardrails.enabled": false }, true)).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      code: "VALIDATION_ERROR",
    });
    expect(ApiError).toBeDefined();
  });
});

describe("AegisRAG UI modules & interactions", () => {
  it("renders AegisRAG primary brand logo without legacy TrustRAG wording", () => {
    const { container } = render(<AegisPrimaryLogo />);
    expect(container.textContent).toContain("AegisRAG");
    expect(container.textContent).not.toContain("TrustRAG");
  });

  it("renders interactive pipeline visualizer and opens inspection drawer on click", () => {
    render(
      <MemoryRouter>
        <PipelineVisualizer health={null} status={null} />
      </MemoryRouter>
    );
    expect(screen.getByText("Input Guardrail")).toBeTruthy();
    expect(screen.getByText("Multi-Signal Detector")).toBeTruthy();
    expect(screen.getByText("Boundary Firewall")).toBeTruthy();
    expect(screen.getByText("Grounded Claim Verifier")).toBeTruthy();
    expect(screen.getAllByText(/Cr = 0\.50/).length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByText("Boundary Firewall"));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText(/Strict Quarantine/)).toBeTruthy();
  });

  it("renders all 13 AegisRAG pages cleanly without runtime errors", () => {
    const pages = [
      { Component: OverviewPage, heading: "Security Overview" },
      { Component: SecurityPlaygroundPage, heading: "Security Playground" },
      { Component: G1GuardrailPage, heading: /G1 — Input Guardrail/ },
      { Component: G2DetectionPage, heading: /G2 — Multi-Signal Detection/ },
      { Component: BoundaryFirewallPage, heading: /Boundary Firewall/ },
      { Component: G3VerificationPage, heading: /G3 — Grounded Claim Verifier/ },
      { Component: EvidenceCorpusPage, heading: /Evidence & Corpus/ },
      { Component: RetrievalExplorerPage, heading: "Retrieval Explorer" },
      { Component: SrmReasoningPage, heading: /SRM \/ Reasoning Engine/ },
      { Component: MonitoringPage, heading: /Monitoring & Observability/ },
      { Component: BenchmarksPage, heading: /Benchmarks & Evaluation/ },
      { Component: AuditLogsPage, heading: "Audit Logs" },
      { Component: ConfigurationPage, heading: "Configuration Management" },
    ];

    for (const { Component, heading } of pages) {
      const { unmount } = render(
        <MemoryRouter>
          <AppProvider>
            <Component />
          </AppProvider>
        </MemoryRouter>
      );
      expect(screen.getByRole("heading", { level: 1, name: heading })).toBeTruthy();
      unmount();
    }
  });

  it("displays mandatory research evaluation disclaimer and G3 leakage trade-off on BenchmarksPage", () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <BenchmarksPage />
        </AppProvider>
      </MemoryRouter>
    );
    expect(screen.getByText("Reported research evaluation — not live production telemetry.")).toBeTruthy();
    expect(screen.getByText(/8% to 48%/)).toBeTruthy();
    expect(screen.getByText("0.8315")).toBeTruthy();
    expect(screen.getByText("0.8448")).toBeTruthy();
  });

  it("hides raw JSON behind collapsed Advanced sections by default on interactive pages", () => {
    const { container } = render(
      <MemoryRouter>
        <AppProvider>
          <G2DetectionPage />
        </AppProvider>
      </MemoryRouter>
    );
    expect(screen.getByText("Advanced: custom passages (JSON)")).toBeTruthy();
    expect(container.textContent).not.toContain('"doc_clean_1"');
    expect(screen.getByText("Run the detector to see results")).toBeTruthy();

    fireEvent.click(screen.getByText("Advanced: custom passages (JSON)"));
    expect(container.textContent).toContain("doc_clean_1");
  });

  it("renders ErrorBoundary with Reload button and collapsed technical details", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const Broken: React.FC = () => {
      throw new Error("Simulated render boom");
    };
    const { container } = render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>
    );
    expect(screen.getByText("Something went wrong displaying this page")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reload/i })).toBeTruthy();
    expect(container.textContent).not.toContain("Simulated render boom");

    fireEvent.click(screen.getByText("Show technical details"));
    expect(container.textContent).toContain("Simulated render boom");
    spy.mockRestore();
  });

  it("renders PageSkeleton and LongRunNotice cancel after 3 seconds", () => {
    const { container } = render(<PageSkeleton />);
    expect(container.querySelectorAll(".aegis-skeleton").length).toBeGreaterThanOrEqual(8);

    const onCancel = vi.fn();
    const { rerender } = render(<LongRunNotice elapsedSeconds={2} onCancel={onCancel} />);
    expect(screen.queryByRole("button", { name: /Cancel/i })).toBeNull();

    rerender(<LongRunNotice elapsedSeconds={4} onCancel={onCancel} label="Running neural G3…" />);
    expect(screen.getByText(/4s elapsed/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("coordinates static boot overlay with 8s timeout UI and non-blocking offline open", () => {
    vi.useFakeTimers();
    const bootEl = document.createElement("div");
    bootEl.id = "aegis-boot";
    bootEl.innerHTML = `
      <div id="aegis-boot-status">Starting…</div>
      <div id="aegis-boot-timeout" data-visible="false">
        <button id="aegis-boot-retry" type="button">Retry</button>
        <button id="aegis-boot-continue" type="button">Continue anyway</button>
      </div>
    `;
    document.body.appendChild(bootEl);

    const origFetch = globalThis.fetch;
    globalThis.fetch = (() => new Promise(() => {})) as typeof fetch;

    const { unmount } = render(<App />);
    expect(document.getElementById("aegis-boot-status")?.textContent).toBe("Connecting to backend…");

    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(document.getElementById("aegis-boot-timeout")?.getAttribute("data-visible")).toBe("true");

    fireEvent.click(document.getElementById("aegis-boot-continue")!);
    expect(bootEl.classList.contains("aegis-boot--leaving")).toBe(true);

    act(() => {
      vi.advanceTimersByTime(220);
    });
    expect(document.getElementById("aegis-boot")).toBeNull();

    unmount();
    globalThis.fetch = origFetch;
    vi.useRealTimers();
  });

  it("normalizes badge labels to sentence case and distinguishes missing data from zero", () => {
    render(
      <div>
        <StatusBadge label="ACTIVE" />
        <StatusBadge label="AWAITING_RUN" />
        <MetricCard label="Missing Metric" value={null} />
        <MetricCard label="Real Zero" value={0} subtitle="Backend returned zero" />
      </div>
    );
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("Awaiting run")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByText("No data yet")).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
  });
});
