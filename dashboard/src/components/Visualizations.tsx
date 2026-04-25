import React, { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { Stats, Source } from "../api";
import SourceHealthMatrix from "./SourceHealthMatrix";
import PriorityDistribution from "./PriorityDistribution";
import { DashboardFilters } from "../types";

interface Props {
  stats: Stats | null;
  sources: Source[];
  filters: DashboardFilters;
  onFilterChange: (key: keyof DashboardFilters, value: string) => void;
}

const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#f97316", "#14b8a6"];

export type TimeRange = "24H" | "7D" | "30D";

const CHART_STYLE = {
  contentStyle: { background: "#0f1117", border: "1px solid #1e2535", borderRadius: 2, fontSize: 10, fontFamily: "monospace" },
  labelStyle: { color: "#94a3b8" },
  itemStyle: { color: "#e2e8f0" },
};

function PanelTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 10 }}>
      {children}
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return <div style={{ fontSize: 11, color: "#334155", padding: "8px 0" }}>No {label} yet</div>;
}

function formatHour(h: number) {
  if (h === 0) return "12 AM";
  if (h < 12) return `${h} AM`;
  if (h === 12) return "12 PM";
  return `${h - 12} PM`;
}

function formatDay(dayStr: string) {
  const d = new Date(dayStr + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatMonthYear(dayStr: string) {
  const d = new Date(dayStr + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

function tickInterval(dataLen: number, maxTicks: number): number {
  if (dataLen <= maxTicks) return 0;
  return Math.ceil(dataLen / maxTicks) - 1;
}

function TimelineChart({ stats, range }: { stats: Stats; range: TimeRange }) {
  if (range === "24H") {
    const rawData = stats.timelineByHour.map((h) => ({ name: formatHour(h.hour), n: h.n }));
    if (rawData.length === 0) return <EmptyState label="timeline data" />;
    return (
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={rawData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <XAxis dataKey="name" tick={{ fontSize: 8, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} interval={tickInterval(rawData.length, 12)} />
          <YAxis tick={{ fontSize: 8, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} />
          <Tooltip {...CHART_STYLE} />
          <Bar dataKey="n" fill="#3b82f6" fillOpacity={0.75} radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (range === "7D") {
    const rawData = stats.timelineByDay.slice(-7).map((d) => ({ name: formatDay(d.day), n: d.n }));
    if (rawData.length === 0) return <EmptyState label="timeline data" />;
    return (
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={rawData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <XAxis dataKey="name" tick={{ fontSize: 8, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} interval={0} />
          <YAxis tick={{ fontSize: 8, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} />
          <Tooltip {...CHART_STYLE} />
          <Bar dataKey="n" fill="#3b82f6" fillOpacity={0.75} radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // 30D
  const rawData = stats.timelineByDay.map((d) => ({ name: formatDay(d.day), fullName: formatMonthYear(d.day), n: d.n }));
  if (rawData.length === 0) return <EmptyState label="timeline data" />;
  const interval = tickInterval(rawData.length, 8);
  return (
    <ResponsiveContainer width="100%" height={150}>
      <BarChart data={rawData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
        <XAxis dataKey="name" tick={{ fontSize: 8, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} interval={interval} />
        <YAxis tick={{ fontSize: 8, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} />
        <Tooltip {...CHART_STYLE} />
        <Bar dataKey="n" fill="#3b82f6" fillOpacity={0.75} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function CategoryChart({ stats, onCategoryClick }: { stats: Stats; onCategoryClick: (cat: string) => void }) {
  const data = stats.categoryCounts.map((c) => ({ name: c.category, n: c.n }));
  if (data.length === 0) return <EmptyState label="categories" />;
  return (
    <ResponsiveContainer width="100%" height={Math.max(140, data.length * 20)}>
      <BarChart data={data} margin={{ top: 0, right: 4, left: -8, bottom: 0 }} layout="vertical"
        onClick={(e) => { if (e?.activePayload?.[0]) onCategoryClick(e.activePayload[0].payload.name); }}>
        <XAxis type="number" tick={{ fontSize: 8, fill: "#475569", fontFamily: "monospace" }} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 8, fill: "#64748b", fontFamily: "monospace" }} tickLine={false} axisLine={false} width={80} />
        <Tooltip {...CHART_STYLE} />
        <Bar dataKey="n" radius={[0, 2, 2, 0]} cursor="pointer">
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.8} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function TopSourcesChart({ stats }: { stats: Stats }) {
  const data = stats.topSourcesBySignals.slice(0, 8);
  const max = data.length > 0 ? data[0].n : 1;
  if (data.length === 0) return <EmptyState label="source data" />;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {data.map((s, i) => (
        <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ fontSize: 9, color: "#334155", minWidth: 14, textAlign: "right", flexShrink: 0 }}>{i + 1}</span>
          <span style={{ fontSize: 10, color: "#64748b", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>{s.name}</span>
          <div style={{ width: 55, background: "#1e2535", borderRadius: 2, height: 4, overflow: "hidden", flexShrink: 0 }}>
            <div style={{ width: `${(s.n / max) * 100}%`, background: COLORS[i % COLORS.length], height: "100%", opacity: 0.8 }} />
          </div>
          <span style={{ fontSize: 10, color: "#94a3b8", minWidth: 28, textAlign: "right", flexShrink: 0 }}>{s.n}</span>
        </div>
      ))}
    </div>
  );
}

function TopTags({ stats }: { stats: Stats }) {
  const data = stats.topTags.slice(0, 10);
  const max = data.length > 0 ? data[0].n : 1;
  if (data.length === 0) return <EmptyState label="tags" />;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {data.map((t) => (
        <div key={t.tag} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span className="tag" style={{ minWidth: 70, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.tag}</span>
          <div style={{ flex: 1, background: "#1e2535", borderRadius: 2, height: 4, overflow: "hidden", minWidth: 0 }}>
            <div style={{ width: `${(t.n / max) * 100}%`, background: "#3b82f6", height: "100%", borderRadius: 2 }} />
          </div>
          <span style={{ fontSize: 10, color: "#64748b", minWidth: 28, textAlign: "right", flexShrink: 0 }}>{t.n}</span>
        </div>
      ))}
    </div>
  );
}

function VisPanel({ title, children, fullWidth = false }: { title: string; children: React.ReactNode; fullWidth?: boolean }) {
  return (
    <div className="panel" style={{ padding: 14, minWidth: 0, gridColumn: fullWidth ? "1 / -1" : undefined }}>
      <PanelTitle>{title}</PanelTitle>
      {children}
    </div>
  );
}

export default function Visualizations({ stats, sources, filters, onFilterChange }: Props) {
  const [range, setRange] = useState<TimeRange>(filters.range ?? "7D");

  if (!stats) return null;

  const filterLabel = filters.category
    ? ` · ${filters.category}`
    : filters.protocol !== "all"
    ? ""
    : "";

  return (
    <div style={{ padding: "12px 24px 16px" }}>
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        gap: 8,
      }}>
        {/* Timeline with range toggle — always full width */}
        <div className="panel" style={{ padding: 14, gridColumn: "1 / -1", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8, flexWrap: "wrap" }}>
            <PanelTitle>Signal Velocity{filterLabel}</PanelTitle>
            <div style={{ display: "flex", gap: 0, border: "1px solid #1e2535", borderRadius: 2, overflow: "hidden", flexShrink: 0 }}>
              {(["24H", "7D", "30D"] as TimeRange[]).map((r) => (
                <button
                  key={r}
                  onClick={() => { setRange(r); onFilterChange("range", r); }}
                  style={{
                    padding: "3px 10px", fontSize: 9, fontWeight: 700, letterSpacing: "0.1em",
                    cursor: "pointer", border: "none", fontFamily: "inherit",
                    background: range === r ? "rgba(59,130,246,0.2)" : "#0f1117",
                    color: range === r ? "#3b82f6" : "#475569",
                    borderRight: r !== "30D" ? "1px solid #1e2535" : "none",
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <TimelineChart stats={stats} range={range} />
        </div>

        <VisPanel title={`By Category${filterLabel}`}>
          <CategoryChart stats={stats} onCategoryClick={(cat) => onFilterChange("category", cat)} />
        </VisPanel>

        <VisPanel title="Top Sources by Signal Count">
          <TopSourcesChart stats={stats} />
        </VisPanel>

        <VisPanel title="Priority Distribution (24h)">
          <PriorityDistribution distribution={stats.priorityDistribution ?? null} />
        </VisPanel>

        <VisPanel title="Top Signal Tags">
          <TopTags stats={stats} />
        </VisPanel>

        <VisPanel title={`Source Health — all active sources`} fullWidth>
          <SourceHealthMatrix sources={sources} />
        </VisPanel>
      </div>
    </div>
  );
}
