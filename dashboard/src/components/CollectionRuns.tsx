import React from "react";
import { Run } from "../api";

interface Props {
  runs: Run[];
}

function duration(run: Run): string {
  if (!run.finished_at) return "running";
  const ms = new Date(run.finished_at).getTime() - new Date(run.started_at).getTime();
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

function StatusBadge({ status }: { status: string }) {
  const cfg = {
    success: { color: "#22c55e", bg: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.2)" },
    running: { color: "#3b82f6", bg: "rgba(59,130,246,0.08)", border: "rgba(59,130,246,0.2)" },
    error: { color: "#ef4444", bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.2)" },
  }[status] || { color: "#64748b", bg: "rgba(71,85,105,0.1)", border: "rgba(71,85,105,0.2)" };

  return (
    <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 2, padding: "1px 6px" }}>
      {status}
    </span>
  );
}

export default function CollectionRuns({ runs }: Props) {
  if (runs.length === 0) {
    return (
      <div style={{ padding: "24px 16px", color: "#334155", fontSize: 12, textAlign: "center" }}>
        No collection runs yet. Click Collect Now to run the first cycle.
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Source</th>
            <th>Status</th>
            <th>Found</th>
            <th>Inserted</th>
            <th>Dupes</th>
            <th>Duration</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          {runs.slice(0, 20).map((r) => (
            <tr key={r.id}>
              <td style={{ fontSize: 11, whiteSpace: "nowrap", color: "#64748b" }}>
                {new Date(r.started_at).toLocaleString()}
              </td>
              <td style={{ fontSize: 11, color: "#94a3b8", maxWidth: 160 }}>
                {r.source_name || <span style={{ color: "#334155" }}>all sources</span>}
              </td>
              <td><StatusBadge status={r.status} /></td>
              <td style={{ textAlign: "right", color: "#94a3b8" }}>{r.items_found ?? 0}</td>
              <td style={{ textAlign: "right", color: "#22c55e" }}>{r.items_inserted ?? 0}</td>
              <td style={{ textAlign: "right", color: "#475569" }}>{r.items_duplicate ?? 0}</td>
              <td style={{ fontSize: 10, color: "#64748b", whiteSpace: "nowrap" }}>{duration(r)}</td>
              <td style={{ fontSize: 10, color: "#ef4444", maxWidth: 200 }}>
                {r.error ? (
                  <span title={r.error}>{r.error.length > 50 ? r.error.slice(0, 50) + "…" : r.error}</span>
                ) : <span style={{ color: "#334155" }}>—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
