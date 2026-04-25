import React from "react";
import { Stats } from "../api";
import { WatchProtocol } from "../constants/protocols";

interface Props {
  stats: Stats | null;
  protocol: WatchProtocol;
}

export type Posture = "NORMAL" | "ELEVATED" | "HIGH";

export function computePosture(stats: Stats | null): Posture {
  if (!stats || !stats.priorityDistribution) return "NORMAL";
  const d = stats.priorityDistribution;
  if ((d.critical + d.high) > 10) return "HIGH";
  if (d.elevated > 20) return "ELEVATED";
  return "NORMAL";
}

function protocolSignals(protocol: WatchProtocol, stats: Stats | null): number | "—" {
  if (!stats) return "—";
  if (protocol.categories.length === 0) return stats.totalSignals;
  return stats.categoryCounts
    .filter((c) => protocol.categories.includes(c.category))
    .reduce((s, c) => s + c.n, 0);
}

interface CardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  dim?: boolean;
}

function Card({ label, value, sub, color = "#e2e8f0", dim }: CardProps) {
  return (
    <div className="panel" style={{ padding: "14px 16px", opacity: dim ? 0.5 : 1 }}>
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#475569", marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color, lineHeight: 1, letterSpacing: "-0.02em", marginBottom: 4 }}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>
      {sub && <div style={{ fontSize: 9, color: "#334155", letterSpacing: "0.06em" }}>{sub}</div>}
    </div>
  );
}

export default function MetricCards({ stats, protocol }: Props) {
  const d = stats?.priorityDistribution;
  const highCount = (d?.critical ?? 0) + (d?.high ?? 0);
  const posture = computePosture(stats);
  const postureColor = posture === "HIGH" ? "#ef4444" : posture === "ELEVATED" ? "#f59e0b" : "#22c55e";
  const protoTotal = protocolSignals(protocol, stats);

  const cards: CardProps[] = [
    {
      label: protocol.id === "all" ? "Total Signals" : `${protocol.name} Signals`,
      value: protoTotal,
      color: "#e2e8f0",
      sub: "all time",
    },
    {
      label: "Signals 24h",
      value: stats?.signalsLast24h ?? "—",
      color: "#22c55e",
      sub: "last 24 hours",
    },
    {
      label: "Active Sources",
      value: stats?.activeSources ?? "—",
      color: "#3b82f6",
      sub: `of ${stats?.totalSources ?? "—"} total`,
    },
    {
      label: "Healthy",
      value: stats?.sourcesHealthy ?? "—",
      color: "#22c55e",
      sub: "sources online",
    },
    {
      label: "Error Sources",
      value: stats?.sourcesError ?? "—",
      color: (stats?.sourcesError ?? 0) > 0 ? "#ef4444" : "#22c55e",
      sub: "need review",
    },
    {
      label: "Last Inserted",
      value: stats?.itemsInsertedLastRun ?? "—",
      color: "#22c55e",
      sub: "last run",
    },
    {
      label: "Dupes Skipped",
      value: stats?.duplicatesSkippedLastRun ?? "—",
      color: "#475569",
      sub: "last run",
    },
    {
      label: "Highest Severity",
      value: highCount > 0 ? `${highCount} HIGH+` : posture,
      color: postureColor,
      sub: "signals 24h",
    },
  ];

  return (
    <div style={{ padding: "12px 24px 4px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8 }}>
        {cards.map((c) => <Card key={c.label} {...c} />)}
      </div>
    </div>
  );
}
