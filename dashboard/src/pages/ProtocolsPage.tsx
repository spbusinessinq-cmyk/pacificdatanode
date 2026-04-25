import React from "react";
import { PROTOCOLS, WatchProtocol } from "../constants/protocols";
import { Stats } from "../api";

interface Props {
  stats: Stats | null;
  selectedProtocol: string;
  onSelectProtocol: (id: string) => void;
  onNavigate: (section: string) => void;
}

function ProtocolCard({ p, stats, isActive, onSelect, onNavigate }: {
  p: WatchProtocol;
  stats: Stats | null;
  isActive: boolean;
  onSelect: () => void;
  onNavigate: () => void;
}) {
  const catCount = stats?.categoryCounts.filter((c) =>
    p.categories.length === 0 || p.categories.includes(c.category)
  ).reduce((sum, c) => sum + c.n, 0) ?? null;

  return (
    <div
      style={{
        padding: "16px",
        background: isActive ? `${p.color}0d` : "#0d1117",
        border: `1px solid ${isActive ? p.color + "40" : "#1e2535"}`,
        borderRadius: 3,
        cursor: "pointer",
        transition: "border-color 0.15s, background 0.15s",
      }}
      onClick={onSelect}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 20, color: p.color }}>{p.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: isActive ? p.color : "#94a3b8" }}>
            {p.name}
          </div>
          {isActive && (
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.12em", color: p.color, marginTop: 1 }}>
              ACTIVE
            </div>
          )}
        </div>
        {catCount !== null && catCount > 0 && (
          <span style={{ fontSize: 11, fontWeight: 700, color: p.color, background: `${p.color}12`, border: `1px solid ${p.color}30`, borderRadius: 2, padding: "2px 7px" }}>
            {catCount.toLocaleString()}
          </span>
        )}
      </div>
      <div style={{ fontSize: 10, color: "#475569", lineHeight: 1.5, marginBottom: 12 }}>
        {p.description}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {p.categories.length === 0 ? (
          <span style={{ fontSize: 9, color: "#334155", padding: "1px 6px", border: "1px solid #1e2535", borderRadius: 2 }}>
            All categories
          </span>
        ) : p.categories.map((cat) => (
          <span key={cat} style={{ fontSize: 9, color: "#64748b", padding: "1px 6px", border: "1px solid #1e2535", borderRadius: 2 }}>
            {cat}
          </span>
        ))}
      </div>
      <button
        className="btn"
        style={{ width: "100%", fontSize: 10, borderColor: isActive ? p.color + "40" : undefined, color: isActive ? p.color : undefined }}
        onClick={(e) => { e.stopPropagation(); onSelect(); onNavigate(); }}
      >
        {isActive ? "▶ View Signals" : "Activate → Signals"}
      </button>
    </div>
  );
}

export default function ProtocolsPage({ stats, selectedProtocol, onSelectProtocol, onNavigate }: Props) {
  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 4 }}>
          Watch Protocols
        </div>
        <div style={{ fontSize: 10, color: "#334155" }}>
          Select a protocol to filter signals by domain. Activate one and jump to Signals to begin monitoring.
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 8 }}>
        {PROTOCOLS.map((p) => (
          <ProtocolCard
            key={p.id}
            p={p}
            stats={stats}
            isActive={selectedProtocol === p.id}
            onSelect={() => onSelectProtocol(p.id)}
            onNavigate={() => onNavigate("signals")}
          />
        ))}
      </div>
    </div>
  );
}
