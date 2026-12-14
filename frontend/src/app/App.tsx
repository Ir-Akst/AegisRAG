import React, { lazy, Suspense, useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useAppContext } from "./AppContext";
import { AppShell } from "../layouts/AppShell";
import { ErrorBoundary, PageSkeleton } from "../components";

const OverviewPage = lazy(() =>
  import("../pages/OverviewPage").then((m) => ({ default: m.OverviewPage }))
);
const SecurityPlaygroundPage = lazy(() =>
  import("../pages/SecurityPlaygroundPage").then((m) => ({ default: m.SecurityPlaygroundPage }))
);
const G1GuardrailPage = lazy(() =>
  import("../pages/G1GuardrailPage").then((m) => ({ default: m.G1GuardrailPage }))
);
const G2DetectionPage = lazy(() =>
  import("../pages/G2DetectionPage").then((m) => ({ default: m.G2DetectionPage }))
);
const BoundaryFirewallPage = lazy(() =>
  import("../pages/BoundaryFirewallPage").then((m) => ({ default: m.BoundaryFirewallPage }))
);
const G3VerificationPage = lazy(() =>
  import("../pages/G3VerificationPage").then((m) => ({ default: m.G3VerificationPage }))
);
const EvidenceCorpusPage = lazy(() =>
  import("../pages/EvidenceCorpusPage").then((m) => ({ default: m.EvidenceCorpusPage }))
);
const RetrievalExplorerPage = lazy(() =>
  import("../pages/RetrievalExplorerPage").then((m) => ({ default: m.RetrievalExplorerPage }))
);
const SrmReasoningPage = lazy(() =>
  import("../pages/SrmReasoningPage").then((m) => ({ default: m.SrmReasoningPage }))
);
const MonitoringPage = lazy(() =>
  import("../pages/MonitoringPage").then((m) => ({ default: m.MonitoringPage }))
);
const BenchmarksPage = lazy(() =>
  import("../pages/BenchmarksPage").then((m) => ({ default: m.BenchmarksPage }))
);
const AuditLogsPage = lazy(() =>
  import("../pages/AuditLogsPage").then((m) => ({ default: m.AuditLogsPage }))
);
const ConfigurationPage = lazy(() =>
  import("../pages/ConfigurationPage").then((m) => ({ default: m.ConfigurationPage }))
);

function removeBootOverlay(): void {
  const boot = document.getElementById("aegis-boot");
  if (!boot) return;
  boot.classList.add("aegis-boot--leaving");
  window.setTimeout(() => {
    boot.remove();
  }, 200);
}

const BootCoordinator: React.FC = () => {
  const { connectionState, refreshTelemetry } = useAppContext();
  const mountedAtRef = useRef<number>(Date.now());
  const dismissedRef = useRef<boolean>(false);

  useEffect(() => {
    const boot = document.getElementById("aegis-boot");
    if (!boot) return;

    const statusEl = document.getElementById("aegis-boot-status");
    const timeoutEl = document.getElementById("aegis-boot-timeout");
    const retryBtn = document.getElementById("aegis-boot-retry");
    const continueBtn = document.getElementById("aegis-boot-continue");

    if (statusEl && connectionState === "checking") {
      statusEl.textContent = "Connecting to backend…";
    }

    const onRetry = () => {
      if (timeoutEl) timeoutEl.setAttribute("data-visible", "false");
      if (statusEl) statusEl.textContent = "Connecting to backend…";
      void refreshTelemetry();
    };
    const onContinue = () => {
      dismissedRef.current = true;
      removeBootOverlay();
    };

    retryBtn?.addEventListener("click", onRetry);
    continueBtn?.addEventListener("click", onContinue);

    const maxTimer = window.setTimeout(() => {
      if (!dismissedRef.current && document.getElementById("aegis-boot")) {
        if (timeoutEl) timeoutEl.setAttribute("data-visible", "true");
      }
    }, 8000);

    return () => {
      window.clearTimeout(maxTimer);
      retryBtn?.removeEventListener("click", onRetry);
      continueBtn?.removeEventListener("click", onContinue);
    };
  }, [refreshTelemetry]);

  useEffect(() => {
    if (dismissedRef.current || connectionState === "checking") return;
    const boot = document.getElementById("aegis-boot");
    if (!boot) return;

    const statusEl = document.getElementById("aegis-boot-status");
    if (statusEl) statusEl.textContent = "Ready";

    const elapsed = Date.now() - mountedAtRef.current;
    const waitMs = Math.max(0, 400 - elapsed);
    const timer = window.setTimeout(() => {
      if (!dismissedRef.current) {
        dismissedRef.current = true;
        removeBootOverlay();
      }
    }, waitMs);

    return () => window.clearTimeout(timer);
  }, [connectionState]);

  return null;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <BootCoordinator />
          <AppShell>
            <ErrorBoundary>
              <Suspense fallback={<PageSkeleton />}>
                <Routes>
                  <Route path="/" element={<OverviewPage />} />
                  <Route path="/playground" element={<SecurityPlaygroundPage />} />
                  <Route path="/g1" element={<G1GuardrailPage />} />
                  <Route path="/g2" element={<G2DetectionPage />} />
                  <Route path="/firewall" element={<BoundaryFirewallPage />} />
                  <Route path="/g3" element={<G3VerificationPage />} />
                  <Route path="/evidence" element={<EvidenceCorpusPage />} />
                  <Route path="/retrieval" element={<RetrievalExplorerPage />} />
                  <Route path="/srm" element={<SrmReasoningPage />} />
                  <Route path="/monitoring" element={<MonitoringPage />} />
                  <Route path="/benchmarks" element={<BenchmarksPage />} />
                  <Route path="/audit" element={<AuditLogsPage />} />
                  <Route path="/configuration" element={<ConfigurationPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </AppShell>
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};
