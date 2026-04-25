import React, { useEffect, useState } from "react";
import { Stats, Source, Run, Signal, API } from "../api";
import { PROTOCOLS } from "../constants/protocols";
import { computePosture } from "../components/MetricCards";
import SourceHealthMatrix from "../components/SourceHealthMatrix";
import PriorityDistribution from "../components/PriorityDistribution";
import WatchProtocolBar from "../components/WatchProtocolBar";
import { DashboardFilters } from "../types";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";

interface Props {
  stats: Stats | null;
  sources: Source[];
  runs: Run[];
  filters: DashboardFilters;
  onFilterChange: (key: keyof DashboardFilters, value: string) => void;
  onNavigate: (section: string) => void;
  onRefresh: () => void;
}

const CHART_STYLE = {
  contentStyle: { background: "#0f1117", border: "1px solid #1e2535", borderRadius: 2, fontSize: 10, fontFamily: "monospace" },
  labelStyle: { color: "#94a3b8" },
  itemStyle: { color: "#e2e8f0" },
};

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#334155", marginBottom: 10 }}>
      {children}
    </div>
  );
}

function MiniCard({ label, value, color = "#e2e8f0", sub }: { label: string; value: string | number; color?: string; sub?: string }) {
  return (
    <div className="panel" style={{ padding: "12px 14px", minWidth: 0 }}>
      <div style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#475569", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color, letterSpacing: "-0.02em", lineHeight: 1 }}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>
      {sub && <div style={{ fontSize: 8, color: "#334155", marginTop: 3, letterSpacing: "0.05em", overflowWrap: "anywhere" }}>{sub}</div>}
    </div>
  );
}

function severityLabel(score: number) {
  if (score >= 70) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 20) return "ELEVATED";
  if (score > 0) return "WATCH";
  return "LOW";
}

function formatRelTime(iso?: string) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function SignalPreviewCard({ signal }: { signal: Signal }) {
  const sev = severityLabel(signal.priority_score);
  const sevColors: Record<string, string> = {
    CRITICAL: "#ef4444", HIGH: "#f97316", ELEVATED: "#f59e0b", WATCH: "#3b82f6", LOW: "#475569",
  };
  const c = sevColors[sev] || "#475569";

  return (
    <div style={{
      padding: "9px 12px",
      background: "#0c1018",
      border: "1px solid #1a2030",
      borderLeft: `3px solid ${c}40`,
      borderRadius: 2,
      display: "flex",
      alignItems: "flex-start",
      gap: 10,
      minWidth: 0,
    }}>
      {signal.priority_score > 0 && (
        <span style={{ fontSize: 8, fontWeight: 700, padding: "2px 5px", border: `1px solid ${c}40`, color: c, background: `${c}12`, borderRadius: 2, flexShrink: 0, marginTop: 2 }}>
          {sev}
        </span>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, color: "#d1d5db", fontWeight: 500, lineHeight: 1.35, overflowWrap: "anywhere" }}>
          {signal.url
            ? <a href={signal.url} target="_blank" rel="noopener noreferrer" style={{ color: "#d1d5db", textDecoration: "none" }}>{signal.title}</a>
            : signal.title}
        </div>
        <div style={{ fontSize: 9, color: "#475569", marginTop: 3 }}>
          {signal.source_name}
          {signal.category && <span style={{ marginLeft: 8, color: "#334155" }}>· {signal.category}</span>}
        </div>
      </div>
      <div style={{ fontSize: 9, color: "#334155", flexShrink: 0, marginTop: 2 }}>{formatRelTime(signal.published_at)}</div>
    </div>
  );
}

function RunSummaryCard({ run }: { run: Run }) {
  const ok = run.status === "success";
  const color = ok ? "#22c55e" : run.status === "error" ? "#ef4444" : "#3b82f6";
  const dur = !run.finished_at ? "running" : (() => {
    const ms = new Date(run.finished_at).getTime() - new Date(run.started_at).getTime();
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  })();

  return (
    <div style={{ padding: "14px 16px", background: "#0c1018", border: "1px solid #1a2030", borderRadius: 2 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#475569" }}>Last Run</span>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color, background: `${color}12`, border: `1px solid ${color}30`, padding: "1px 6px", borderRadius: 2 }}>{run.status}</span>
      </div>
      <div style={{ fontSize: 9, color: "#334155", marginBottom: 10 }}>
        {new Date(run.started_at).toLocaleString()} · {dur}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {[
          { label: "Found", value: run.items_found ?? 0, color: "#94a3b8" },
          { label: "New", value: run.items_inserted ?? 0, color: "#22c55e" },
          { label: "Dupes", value: run.items_duplicate ?? 0, color: "#475569" },
        ].map((m) => (
          <div key={m.label} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: m.color }}>{m.value.toLocaleString()}</div>
            <div style={{ fontSize: 8, color: "#334155", letterSpacing: "0.06em", textTransform: "uppercase" }}>{m.label}</div>
          </div>
        ))}
      </div>
      {run.error && (
        <div style={{ marginTop: 8, fontSize: 9, color: "#ef4444", borderTop: "1px solid #1e2535", paddingTop: 8, overflowWrap: "anywhere" }}>
          {run.error.slice(0, 100)}
        </div>
      )}
    </div>
  );
}

function CategoryBar({ stats }: { stats: Stats }) {
  const data = stats.categoryCounts.slice(0, 8);
  const max = data.length > 0 ? data[0].n : 1;
  const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#f97316"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {data.map((c, i) => (
        <div key={c.category} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ fontSize: 9, color: "#64748b", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>{c.category}</span>
          <div style={{ width: 70, background: "#1e2535", borderRadius: 2, height: 4, overflow: "hidden", flexShrink: 0 }}>
            <div style={{ width: `${(c.n / max) * 100}%`, background: COLORS[i % COLORS.length], height: "100%", borderRadius: 2, opacity: 0.8 }} />
          </div>
          <span style={{ fontSize: 9, color: "#94a3b8", minWidth: 32, textAlign: "right" }}>{c.n.toLocaleString()}</span>
        </div>
      ))}
      {data.length === 0 && <div style={{ fontSize: 11, color: "#334155" }}>No category data for current filter.</div>}
    </div>
  );
}

export default function OverviewPage({ stats, sources, runs, filters, onFilterChange, onNavigate, onRefresh }: Props) {
  const [topSignals, setTopSignals] = useState<Signal[]>([]);
  const posture = computePosture(stats);
  const postureColor = posture === "HIGH" ? "#ef4444" : posture === "ELEVATED" ? "#f59e0b" : "#22c55e";
  const errorSources = sources.filter((s) => s.last_status === "error").length;
  const lastRun = runs.length > 0 ? runs[0] : null;

  // Derive category filter from selected protocol
  const proto = PROTOCOLS.find((p) => p.id === filters.protocol);

  useEffect(() => {
    const params: Record<string, string> = { limit: "6", offset: "0" };
    if (filters.category) {
      params.category = filters.category;
    } else if (proto && proto.categories.length > 0) {
      params.categories = proto.categories.join(",");
    }
    if (filters.severity) params.severity = filters.severity;
    API.getSignals(params)
      .then((p) => setTopSignals(p.data))
      .catch(() => {});
  }, [filters.protocol, filters.category, filters.severity]);

  const hourData = stats?.timelineByHour.map((h) => {
    const hr = h.hour;
    const label = hr === 0 ? "12 AM" : hr < 12 ? `${hr} AM` : hr === 12 ? "12 PM" : `${hr - 12} PM`;
    return { name: label, n: h.n };
  }) ?? [];

  const filterLabel = filters.category
    ? filters.category
    : proto && proto.id !== "all"
    ? proto.name
    : null;

  return (
    <div style={{ padding: "0 0 40px" }}>
      {/* Page header */}
      <div style={{ padding: "18px 24px 16px", borderBottom: "1px solid #1a2030", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#3b82f6" }}>
            ◈ Overview
          </div>
          <div style={{ fontSize: 10, color: "#475569", marginTop: 2, lineHeight: 1.35 }}>
            Signal summary, collection status, and posture readout
            {filterLabel && <span style={{ marginLeft: 8, color: "#6366f1" }}>· {filterLabel}</span>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 9, fontWeight: 700, padding: "4px 10px", background: `${postureColor}10`, border: `1px solid ${postureColor}30`, color: postureColor, borderRadius: 2, letterSpacing: "0.08em" }}>
            ● {posture}
          </span>
          <button className="btn" onClick={() => onNavigate("signals")} style={{ fontSize: 10 }}>
            ≡ Signals →
          </button>
          <button className="btn" onClick={() => onNavigate("sources")} style={{ fontSize: 10 }}>
            ⬡ Sources →
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate("briefs")} style={{ fontSize: 10 }}>
            ▤ Brief →
          </button>
        </div>
      </div>

      {/* Protocol bar */}
      <WatchProtocolBar selected={filters.protocol} onSelect={(id) => onFilterChange("protocol", id)} stats={stats} />

      {/* Key metrics */}
      <div style={{ padding: "14px 24px 8px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 8 }}>
          <MiniCard label="Total Signals" value={stats?.totalSignals ?? "—"} color="#e2e8f0" sub={filterLabel ? `filtered: ${filterLabel}` : "all time"} />
          <MiniCard label="Signals 24h" value={stats?.signalsLast24h ?? "—"} color="#22c55e" sub="last 24 hours" />
          <MiniCard label="Active Sources" value={stats?.activeSources ?? "—"} color="#3b82f6" sub={`of ${stats?.totalSources ?? "—"} total`} />
          <MiniCard label="Error Sources" value={errorSources} color={errorSources > 0 ? "#ef4444" : "#22c55e"} sub="need review" />
          <MiniCard label="Critical / High" value={`${(stats?.priorityDistribution.critical ?? 0) + (stats?.priorityDistribution.high ?? 0)}`} color={postureColor} sub="signals 24h" />
          <MiniCard label="Last Inserted" value={stats?.itemsInsertedLastRun ?? "—"} color="#22c55e" sub="last run" />
        </div>
      </div>

      {/* Charts row */}
      <div style={{ padding: "8px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8 }}>
          {/* Signal velocity */}
          <div className="panel" style={{ padding: 14 }}>
            <SectionLabel>Signal Velocity · 24h{filterLabel ? ` · ${filterLabel}` : ""}</SectionLabel>
            {hourData.length > 0 ? (
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={hourData} margin={{ top: 0, right: 4, left: -24, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 7, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} interval={3} />
                  <YAxis tick={{ fontSize: 7, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} />
                  <Tooltip {...CHART_STYLE} />
                  <Bar dataKey="n" fill="#3b82f6" fillOpacity={0.75} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 120, display: "flex", alignItems: "center", justifyContent: "center", color: "#334155", fontSize: 11 }}>No timeline data</div>
            )}
          </div>
        </div>

        {/* Priority distribution alongside category breakdown */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 8, marginTop: 8 }}>
          <div className="panel" style={{ padding: 14, minWidth: 0 }}>
            <SectionLabel>Priority Distribution · 24h</SectionLabel>
            <PriorityDistribution distribution={stats?.priorityDistribution ?? null} />
          </div>
          <div className="panel" style={{ padding: 14, minWidth: 0 }}>
            <SectionLabel>Signals by Category</SectionLabel>
            {stats ? <CategoryBar stats={stats} /> : <div style={{ color: "#334155", fontSize: 11 }}>Loading…</div>}
          </div>
        </div>
      </div>

      {/* Middle row: signals preview + run summary + source health */}
      <div style={{ padding: "0 24px 8px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, auto)", gap: 8, alignItems: "start" }}>
          {/* Latest signals */}
          <div className="panel" style={{ padding: 14, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8, flexWrap: "wrap" }}>
              <SectionLabel>
                Latest Signals{filterLabel ? ` · ${filterLabel}` : ""}
              </SectionLabel>
              <button className="btn" style={{ fontSize: 9, padding: "2px 8px" }} onClick={() => onNavigate("signals")}>
                View All →
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {topSignals.length === 0 ? (
                <div style={{ color: "#334155", fontSize: 11, padding: "16px 0" }}>No signals yet. Click Collect Now.</div>
              ) : (
                topSignals.map((s) => <SignalPreviewCard key={s.id} signal={s} />)
              )}
            </div>
          </div>

          {/* Right column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "clamp(220px, 280px, 320px)" }}>
            {lastRun ? (
              <RunSummaryCard run={lastRun} />
            ) : (
              <div className="panel" style={{ padding: 14 }}>
                <SectionLabel>Last Run</SectionLabel>
                <div style={{ color: "#334155", fontSize: 11 }}>No runs yet.</div>
              </div>
            )}

            <div className="panel" style={{ padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8 }}>
                <SectionLabel>Source Health</SectionLabel>
                <button className="btn" style={{ fontSize: 8, padding: "2px 7px" }} onClick={() => onNavigate("sources")}>Manage →</button>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {[
                  { label: "Healthy", value: stats?.sourcesHealthy ?? 0, color: "#22c55e" },
                  { label: "Warning", value: stats?.sourcesWarning ?? 0, color: "#f59e0b" },
                  { label: "Error", value: errorSources, color: "#ef4444" },
                ].map((m) => (
                  <div key={m.label} style={{ flex: 1, textAlign: "center", minWidth: 44 }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: m.color }}>{m.value}</div>
                    <div style={{ fontSize: 8, color: "#475569", letterSpacing: "0.06em" }}>{m.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding: "12px 14px 0" }}>
                <SectionLabel>Source Health Matrix</SectionLabel>
              </div>
              <SourceHealthMatrix sources={sources} />
            </div>
          </div>
        </div>
      </div>

      {/* Action footer */}
      <div style={{ padding: "8px 24px 0" }}>
        <div style={{ padding: "14px 16px", background: "#080a0f", border: "1px solid #1a2030", borderRadius: 2, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 9, color: "#334155", letterSpacing: "0.08em", marginRight: 4 }}>WORKSPACE</span>
          {[
            { label: "≡ Signal Explorer", section: "signals" },
            { label: "▦ Visual Charts", section: "visuals" },
            { label: "⬡ Source Library", section: "sources" },
            { label: "⬢ Watch Protocols", section: "protocols" },
            { label: "▤ Brief Builder", section: "briefs" },
            { label: "↺ Collection Runs", section: "runs" },
            { label: "◇ Tools", section: "tools" },
          ].map((a) => (
            <button key={a.section} className="btn" onClick={() => onNavigate(a.section)} style={{ fontSize: 9, padding: "4px 10px" }}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
