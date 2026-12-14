import React, { useCallback, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useAppContext } from "./AppContext";
import { AppShell } from "../layouts/AppShell";
import { ErrorBoundary, StartupSplash } from "../components";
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
} from "../pages";

const AppRootContent: React.FC = () => {
  const { connectionState } = useAppContext();
  const [bootComplete, setBootComplete] = useState(false);

  const handleBootComplete = useCallback(() => {
    setBootComplete(true);
  }, []);

  if (!bootComplete) {
    return (
      <StartupSplash
        durationMs={3000}
        connectionState={connectionState}
        onComplete={handleBootComplete}
      />
    );
  }

  return (
    <AppShell>
      <ErrorBoundary>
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
      </ErrorBoundary>
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRootContent />
      </AppProvider>
    </BrowserRouter>
  );
};
