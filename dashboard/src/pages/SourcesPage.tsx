import React from "react";
import SourceLibrary from "../components/SourceLibrary";
import { Source } from "../api";

interface Props {
  sources: Source[];
  onRefresh: () => void;
}

export default function SourcesPage({ sources, onRefresh }: Props) {
  const errorCount  = sources.filter((s) => s.last_status === "error").length;
  const reviewCount = sources.filter((s) => s.last_status === "needs_review").length;
  const activeCount = sources.filter((s) => s.active).length;

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 4 }}>
            Sources
          </div>
          <div style={{ fontSize: 10, color: "#334155" }}>
            Manage data sources, add custom feeds, and monitor source health.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <span style={{ fontSize: 10, color: "#22c55e", padding: "3px 8px", border: "1px solid rgba(34,197,94,0.2)", background: "rgba(34,197,94,0.06)", borderRadius: 2 }}>
            {activeCount} active
          </span>
          {errorCount > 0 && (
            <span style={{ fontSize: 10, color: "#ef4444", padding: "3px 8px", border: "1px solid rgba(239,68,68,0.2)", background: "rgba(239,68,68,0.06)", borderRadius: 2 }}>
              {errorCount} error{errorCount > 1 ? "s" : ""}
            </span>
          )}
          {reviewCount > 0 && (
            <span style={{ fontSize: 10, color: "#6366f1", padding: "3px 8px", border: "1px solid rgba(99,102,241,0.2)", background: "rgba(99,102,241,0.06)", borderRadius: 2 }}>
              {reviewCount} needs review
            </span>
          )}
        </div>
      </div>
      <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <SourceLibrary sources={sources} onRefresh={onRefresh} />
      </div>
    </div>
  );
}
