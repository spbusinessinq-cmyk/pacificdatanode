import React, { useState } from "react";
import ToolsPanel from "../components/ToolsPanel";
import { API } from "../api";

interface Props {
  onRefresh: () => void;
}

const ENDPOINTS = [
  { method: "GET",    path: "/health",                  desc: "Health check and DB status" },
  { method: "GET",    path: "/sources",                 desc: "List all sources (filter: status, active)" },
  { method: "POST",   path: "/sources",                 desc: "Create a new source" },
  { method: "PATCH",  path: "/sources/:id",             desc: "Update a source by ID" },
  { method: "DELETE", path: "/sources/:id",             desc: "Delete source and all its signals" },
  { method: "POST",   path: "/sources/reset-defaults",  desc: "Restore missing default public sources" },
  { method: "POST",   path: "/sources/disable-errors",  desc: "Disable all sources in error state" },
  { method: "POST",   path: "/sources/retry-errors",    desc: "Clear errors and re-enable sources" },
  { method: "GET",    path: "/signals",                 desc: "List signals (limit, offset, q, category, region, severity)" },
  { method: "DELETE", path: "/signals/clear",           desc: "Permanently delete all collected signals" },
  { method: "GET",    path: "/stats",                   desc: "Aggregated stats and priority distribution" },
  { method: "GET",    path: "/runs",                    desc: "Last 100 collection run records" },
  { method: "POST",   path: "/collect-now",             desc: "Trigger an immediate collection cycle" },
];

const METHOD_COLORS: Record<string, string> = {
  GET: "#22c55e",
  POST: "#3b82f6",
  PATCH: "#f59e0b",
  DELETE: "#ef4444",
};

const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

function ExportBtn({ label, desc, onClick, busy }: { label: string; desc: string; onClick: () => void; busy: boolean }) {
  return (
    <div style={{ padding: "12px", background: "#161b25", border: "1px solid #1e2535", borderRadius: 2 }}>
      <div style={{ fontSize: 10, color: "#64748b", marginBottom: 6, lineHeight: 1.4 }}>{desc}</div>
      <button className="btn" style={{ width: "100%", fontSize: 10 }} onClick={onClick} disabled={busy}>
        {busy ? "…" : label}
      </button>
    </div>
  );
}

export default function ToolsPage({ onRefresh }: Props) {
  const [apiOpen, setApiOpen] = useState(false);
  const [exportingStats, setExportingStats] = useState(false);
  const [exportingSignals, setExportingSignals] = useState(false);

  async function exportStatsJson() {
    setExportingStats(true);
    try {
      const stats = await API.getStats();
      const blob = new Blob([JSON.stringify(stats, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `pacific-stats-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    } catch (err) {
      console.error("Export stats failed:", err);
    } finally {
      setExportingStats(false);
    }
  }

  async function exportSignalsCsv() {
    setExportingSignals(true);
    try {
      const page = await API.getSignals({ limit: "500", offset: "0" });
      const headers = ["id", "title", "source", "category", "region", "severity", "priority_score", "published_at", "url", "tags"];
      const rows = page.data.map((s) => [
        s.id,
        `"${(s.title || "").replace(/"/g, '""')}"`,
        `"${(s.source_name || "").replace(/"/g, '""')}"`,
        s.category || "",
        s.region || "",
        s.priority_score >= 70 ? "CRITICAL" : s.priority_score >= 50 ? "HIGH" : s.priority_score >= 20 ? "ELEVATED" : s.priority_score > 0 ? "WATCH" : "LOW",
        s.priority_score,
        s.published_at || "",
        s.url || "",
        (s.tags || []).join(";"),
      ]);
      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `pacific-signals-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
    } catch (err) {
      console.error("Export signals failed:", err);
    } finally {
      setExportingSignals(false);
    }
  }

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 4 }}>
          Tools
        </div>
        <div style={{ fontSize: 10, color: "#334155" }}>
          Maintenance operations, data exports, and source management utilities.
        </div>
      </div>

      {/* Source management */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#334155", marginBottom: 8 }}>
          Source Management
        </div>
        <div className="panel" style={{ padding: 0 }}>
          <ToolsPanel onRefresh={onRefresh} />
        </div>
      </div>

      {/* Exports */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#334155", marginBottom: 8, marginTop: 16 }}>
          Data Exports
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
          <ExportBtn
            label="↓ Export Stats JSON"
            desc="Download current aggregated stats as a JSON file"
            busy={exportingStats}
            onClick={exportStatsJson}
          />
          <ExportBtn
            label="↓ Export Signals CSV"
            desc="Download up to 500 latest signals as a spreadsheet"
            busy={exportingSignals}
            onClick={exportSignalsCsv}
          />
        </div>
      </div>

      {/* API Reference */}
      <div style={{ marginTop: 20 }}>
        <button
          className="btn"
          style={{ width: "100%", justifyContent: "space-between", fontSize: 10, padding: "10px 14px" }}
          onClick={() => setApiOpen((v) => !v)}
        >
          <span>◎ API Reference</span>
          <span style={{ color: "#334155" }}>{apiOpen ? "▲ COLLAPSE" : "▼ EXPAND"}</span>
        </button>

        {apiOpen && (
          <div className="panel" style={{ marginTop: 4, padding: 0 }}>
            <div style={{ padding: "10px 14px", borderBottom: "1px solid #1e2535" }}>
              <span style={{ fontSize: 10, color: "#475569" }}>API base: </span>
              <code style={{ fontSize: 10, color: "#93c5fd" }}>{BASE}</code>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {ENDPOINTS.map((ep) => (
                    <tr key={ep.method + ep.path}>
                      <td>
                        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", color: METHOD_COLORS[ep.method] || "#94a3b8" }}>
                          {ep.method}
                        </span>
                      </td>
                      <td>
                        <code style={{ fontSize: 10, color: "#e2e8f0", background: "rgba(30,37,53,0.5)", padding: "1px 6px", borderRadius: 2, whiteSpace: "nowrap" }}>
                          {ep.path}
                        </code>
                      </td>
                      <td style={{ color: "#64748b", fontSize: 11 }}>{ep.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
