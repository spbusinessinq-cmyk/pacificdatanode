import React, { useState, useCallback, useEffect, useMemo } from "react";
import Header from "./components/Header";
import NavRail, { SectionId } from "./components/NavRail";
import { useHealth, useSources, useStats, useRuns } from "./hooks/useData";
import { API, CollectResult, StatsFilters } from "./api";
import { computePosture } from "./components/MetricCards";
import { getProtocol } from "./constants/protocols";
import { DashboardFilters } from "./types";

export type { DashboardFilters };

import OverviewPage from "./pages/OverviewPage";
import VisualsPage from "./pages/VisualsPage";
import SignalsPage from "./pages/SignalsPage";
import SourcesPage from "./pages/SourcesPage";
import ProtocolsPage from "./pages/ProtocolsPage";
import BriefsPage from "./pages/BriefsPage";
import RunsPage from "./pages/RunsPage";
import ToolsPage from "./pages/ToolsPage";

function lsGet<T>(key: string, def: T): T {
  try { return (JSON.parse(localStorage.getItem(key) || "null") as T) ?? def; }
  catch { return def; }
}
function lsSet(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionId>(() => lsGet("activeSection", "overview"));
  const [lastRefreshed, setLastRefreshed] = useState("");
  const [lastCollect, setLastCollect] = useState<CollectResult | null>(null);

  const [filters, setFilters] = useState<DashboardFilters>(() => ({
    protocol: lsGet("proto", "all"),
    range:    lsGet("range", "7D") as "24H" | "7D" | "30D",
    category: "",
    region:   "",
    severity: "",
  }));

  const setFilter = useCallback((key: keyof DashboardFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  useEffect(() => { lsSet("activeSection", activeSection); }, [activeSection]);
  useEffect(() => { lsSet("proto", filters.protocol); }, [filters.protocol]);
  useEffect(() => { lsSet("range", filters.range); }, [filters.range]);

  const apiStatus = useHealth();
  const { sources, refresh: refreshSources } = useSources();
  const { runs, refresh: refreshRuns } = useRuns();

  const statsFilter = useMemo((): StatsFilters => {
    const proto = getProtocol(filters.protocol);
    const cats: string[] = filters.category
      ? [filters.category]
      : proto.categories;
    const f: StatsFilters = {};
    if (cats.length > 0) f.categories = cats.join(",");
    if (filters.severity) f.severity = filters.severity;
    return f;
  }, [filters.protocol, filters.category, filters.severity]);

  const { stats, refresh: refreshStats } = useStats(statsFilter);

  const refreshAll = useCallback((result?: CollectResult) => {
    refreshSources();
    refreshStats();
    refreshRuns();
    setLastRefreshed(new Date().toLocaleTimeString());
    if (result) setLastCollect(result);
  }, [refreshSources, refreshStats, refreshRuns]);

  const posture = computePosture(stats);
  const errorCount = sources.filter((s) => s.last_status === "error").length;

  function navigate(section: string) {
    setActiveSection(section as SectionId);
  }

  if (apiStatus === "error") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 40, color: "#ef4444" }}>◈</div>
        <div style={{ fontWeight: 700, letterSpacing: "0.12em", color: "#ef4444", fontSize: 14 }}>API UNAVAILABLE</div>
        <div style={{ color: "#475569", fontSize: 12 }}>Check that the pacific-api Docker container is running.</div>
        <div style={{ fontSize: 10, color: "#334155" }}>Expected: {import.meta.env.VITE_API_URL || "http://localhost:8088"}</div>
      </div>
    );
  }

  function renderPage() {
    switch (activeSection) {
      case "overview":
        return (
          <OverviewPage
            stats={stats}
            sources={sources}
            runs={runs}
            filters={filters}
            onFilterChange={setFilter}
            onNavigate={navigate}
            onRefresh={refreshAll}
          />
        );
      case "visuals":
        return (
          <VisualsPage
            stats={stats}
            sources={sources}
            filters={filters}
            onFilterChange={setFilter}
          />
        );
      case "signals":
        return (
          <SignalsPage
            sources={sources}
            filters={filters}
            onFilterChange={setFilter}
          />
        );
      case "sources":
        return (
          <SourcesPage
            sources={sources}
            onRefresh={() => { refreshSources(); refreshStats(); }}
          />
        );
      case "protocols":
        return (
          <ProtocolsPage
            stats={stats}
            selectedProtocol={filters.protocol}
            onSelectProtocol={(id) => setFilter("protocol", id)}
            onNavigate={navigate}
          />
        );
      case "briefs":
        return (
          <BriefsPage
            stats={stats}
            sources={sources}
            filters={filters}
          />
        );
      case "runs":
        return <RunsPage runs={runs} stats={stats} />;
      case "tools":
        return <ToolsPage onRefresh={refreshAll} />;
      default:
        return null;
    }
  }

  return (
    <div className="app-shell" style={{ background: "#0a0c10" }}>
      <Header
        apiStatus={apiStatus}
        lastRefreshed={lastRefreshed}
        onCollectDone={refreshAll}
        onBriefOpen={() => navigate("briefs")}
        activeSources={stats?.activeSources}
        lastInserted={lastCollect?.itemsInserted ?? stats?.itemsInsertedLastRun}
        lastDuplicates={lastCollect?.duplicatesSkipped ?? stats?.duplicatesSkippedLastRun}
        posture={posture}
      />

      <div className="app-body">
        <NavRail
          active={activeSection}
          onSelect={setActiveSection}
          errorsBadge={errorCount}
        />

        <main className="app-main">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
