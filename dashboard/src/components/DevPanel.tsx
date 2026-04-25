import React from "react";

const ENDPOINTS = [
  { method: "GET",    path: "/health",                  desc: "Health check + DB status" },
  { method: "GET",    path: "/sources",                 desc: "List all sources (filter: status, active)" },
  { method: "POST",   path: "/sources",                 desc: "Create a source" },
  { method: "PATCH",  path: "/sources/:id",             desc: "Update a source" },
  { method: "DELETE", path: "/sources/:id",             desc: "Delete source + signals" },
  { method: "POST",   path: "/sources/reset-defaults",  desc: "Restore missing default sources" },
  { method: "POST",   path: "/sources/disable-errors",  desc: "Disable all error sources" },
  { method: "POST",   path: "/sources/retry-errors",    desc: "Clear errors and re-enable for retry" },
  { method: "GET",    path: "/signals",                 desc: "Signals (limit, offset, categories, q, region, from, to)" },
  { method: "DELETE", path: "/signals/clear",           desc: "Clear all signals (destructive)" },
  { method: "GET",    path: "/stats",                   desc: "Aggregated stats + priority distribution" },
  { method: "GET",    path: "/runs",                    desc: "Last 100 collection runs" },
  { method: "POST",   path: "/collect-now",             desc: "Trigger immediate collection" },
];

const METHOD_COLORS: Record<string, string> = {
  GET: "#22c55e",
  POST: "#3b82f6",
  PATCH: "#f59e0b",
  DELETE: "#ef4444",
};

const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export default function DevPanel() {
  return (
    <div style={{ padding: "12px 16px" }}>
      <div style={{ fontSize: 10, color: "#475569", marginBottom: 10, letterSpacing: "0.06em" }}>
        API base: <span style={{ color: "#93c5fd" }}>{BASE}</span>
      </div>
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
                <code style={{ fontSize: 11, color: "#e2e8f0", background: "rgba(30,37,53,0.5)", padding: "1px 6px", borderRadius: 2 }}>
                  {ep.path}
                </code>
              </td>
              <td style={{ color: "#64748b", fontSize: 11 }}>{ep.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
