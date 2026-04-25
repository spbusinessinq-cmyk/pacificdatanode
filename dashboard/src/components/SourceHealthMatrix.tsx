import React, { useState } from "react";
import { Source } from "../api";

interface Props {
  sources: Source[];
}

export default function SourceHealthMatrix({ sources }: Props) {
  const [hovered, setHovered] = useState<Source | null>(null);

  if (sources.length === 0) {
    return (
      <div style={{ padding: 16, color: "#334155", fontSize: 11 }}>No sources configured.</div>
    );
  }

  function cellColor(s: Source) {
    if (!s.active) return "#1e2535";
    switch (s.last_status) {
      case "healthy": return "#22c55e";
      case "warning": return "#f59e0b";
      case "error": return "#ef4444";
      default: return "#475569";
    }
  }

  function cellOpacity(s: Source) {
    if (!s.active) return 0.3;
    return s.last_status === "healthy" ? 0.8 : 0.9;
  }

  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, padding: "12px 16px" }}>
        {sources.map((s) => (
          <div
            key={s.id}
            onMouseEnter={() => setHovered(s)}
            onMouseLeave={() => setHovered(null)}
            style={{
              width: 16,
              height: 16,
              borderRadius: 2,
              background: cellColor(s),
              opacity: cellOpacity(s),
              cursor: "pointer",
              transition: "transform 0.1s, opacity 0.1s",
              flexShrink: 0,
            }}
            onMouseOver={(e) => { (e.currentTarget as HTMLDivElement).style.transform = "scale(1.4)"; }}
            onMouseOut={(e) => { (e.currentTarget as HTMLDivElement).style.transform = "scale(1)"; }}
          />
        ))}
      </div>

      {hovered && (
        <div style={{
          position: "absolute",
          bottom: "calc(100% + 4px)",
          left: 16,
          background: "#161b25",
          border: "1px solid #1e2535",
          borderRadius: 3,
          padding: "8px 12px",
          zIndex: 50,
          minWidth: 200,
          pointerEvents: "none",
        }}>
          <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 12, marginBottom: 4 }}>{hovered.name}</div>
          <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>{hovered.category} · {hovered.region}</div>
          <div style={{ fontSize: 10, color: hovered.last_status === "healthy" ? "#22c55e" : hovered.last_status === "error" ? "#ef4444" : "#f59e0b" }}>
            {hovered.last_status || "never checked"} · {hovered.signal_count ?? 0} signals
          </div>
          {hovered.last_error && (
            <div style={{ fontSize: 9, color: "#ef4444", marginTop: 4 }}>{hovered.last_error}</div>
          )}
        </div>
      )}

      <div style={{ display: "flex", gap: 12, padding: "4px 16px 12px", borderTop: "1px solid #0f1117" }}>
        {[
          { color: "#22c55e", label: "Healthy" },
          { color: "#f59e0b", label: "Warning" },
          { color: "#ef4444", label: "Error" },
          { color: "#475569", label: "Never checked" },
          { color: "#1e2535", label: "Inactive", opacity: 0.5 },
        ].map((l) => (
          <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: 1, background: l.color, opacity: l.opacity ?? 1 }} />
            <span style={{ fontSize: 9, color: "#475569", letterSpacing: "0.06em" }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
