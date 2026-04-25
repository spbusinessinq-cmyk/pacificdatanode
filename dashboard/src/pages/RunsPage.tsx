import React from "react";
import CollectionRuns from "../components/CollectionRuns";
import { Run, Stats } from "../api";

interface Props {
  runs: Run[];
  stats: Stats | null;
}

function StatChip({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div style={{ padding: "10px 14px", background: "#0d1117", border: "1px solid #1e2535", borderRadius: 2 }}>
      <div style={{ fontSize: 9, color: "#334155", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "monospace", color: color ?? "#e2e8f0" }}>{value}</div>
    </div>
  );
}

export default function RunsPage({ runs, stats }: Props) {
  const successRuns = runs.filter((r) => r.status === "success").length;
  const errorRuns = runs.filter((r) => r.status === "error").length;
  const totalInserted = runs.reduce((s, r) => s + (r.items_inserted ?? 0), 0);
  const totalFound = runs.reduce((s, r) => s + (r.items_found ?? 0), 0);

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 4 }}>
          Collection Runs
        </div>
        <div style={{ fontSize: 10, color: "#334155" }}>
          History of all data collection cycles, insertion counts, and error logs.
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8, marginBottom: 16 }}>
        <StatChip label="Total Runs" value={runs.length} />
        <StatChip label="Success" value={successRuns} color="#22c55e" />
        <StatChip label="Errors" value={errorRuns} color={errorRuns > 0 ? "#ef4444" : "#334155"} />
        <StatChip label="Total Found" value={totalFound.toLocaleString()} />
        <StatChip label="Total Inserted" value={totalInserted.toLocaleString()} color="#3b82f6" />
        <StatChip label="Last Run Insert" value={stats?.itemsInsertedLastRun?.toLocaleString() ?? "—"} />
        <StatChip label="Dupes Skipped" value={stats?.duplicatesSkippedLastRun?.toLocaleString() ?? "—"} color="#475569" />
      </div>

      <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div className="table-scroll">
          <CollectionRuns runs={runs} />
        </div>
      </div>
    </div>
  );
}
