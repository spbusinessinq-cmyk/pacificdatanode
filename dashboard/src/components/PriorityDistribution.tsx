import React from "react";
import { PriorityDistribution as PD } from "../api";

interface Props {
  distribution: PD | null;
}

const BANDS = [
  { key: "critical" as const, label: "CRITICAL", color: "#ef4444", min: 70 },
  { key: "high" as const,     label: "HIGH",     color: "#f97316", min: 50 },
  { key: "elevated" as const, label: "ELEVATED", color: "#f59e0b", min: 20 },
  { key: "watch" as const,    label: "WATCH",    color: "#3b82f6", min: 1  },
  { key: "low" as const,      label: "LOW",      color: "#475569", min: 0  },
];

export default function PriorityDistribution({ distribution }: Props) {
  if (!distribution) {
    return <div style={{ padding: 16, color: "#334155", fontSize: 11 }}>No data</div>;
  }

  const total = Object.values(distribution).reduce((s, v) => s + v, 0) || 1;

  return (
    <div style={{ padding: "12px 16px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {BANDS.map((band) => {
          const count = distribution[band.key] ?? 0;
          const pct = (count / total) * 100;
          return (
            <div key={band.key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{
                fontSize: 9, fontWeight: 700, letterSpacing: "0.1em",
                color: band.color, minWidth: 60, textAlign: "right",
              }}>
                {band.label}
              </span>
              <div style={{ flex: 1, background: "#1e2535", borderRadius: 2, height: 6, overflow: "hidden" }}>
                <div style={{
                  width: `${pct}%`,
                  background: band.color,
                  height: "100%",
                  borderRadius: 2,
                  transition: "width 0.5s ease",
                  opacity: 0.85,
                }} />
              </div>
              <span style={{ fontSize: 11, color: count > 0 ? band.color : "#334155", minWidth: 30, textAlign: "right" }}>
                {count}
              </span>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 10, fontSize: 10, color: "#334155", letterSpacing: "0.06em" }}>
        {total} signals scored · last 24h
      </div>
    </div>
  );
}
