import React, { useState } from "react";
import { Signal, Source, SignalsPage } from "../api";
import SignalDrawer from "./SignalDrawer";
import { WatchProtocol } from "../constants/protocols";

interface Props {
  page: SignalsPage | null;
  sources: Source[];
  loading: boolean;
  protocol: WatchProtocol;
  onLoadMore: () => void;
  onSearch: (q: string) => void;
  onCategoryFilter: (cat: string) => void;
  onRegionFilter: (reg: string) => void;
  onSeverityFilter: (sev: string) => void;
  onPageSizeChange: (n: number) => void;
  pageSize: number;
  searchQ: string;
  categoryFilter: string;
  regionFilter: string;
  severityFilter: string;
}

function severityLabel(score: number): string {
  if (score >= 70) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 20) return "ELEVATED";
  if (score > 0) return "WATCH";
  return "LOW";
}

function SeverityBadge({ score }: { score: number }) {
  const label = severityLabel(score);
  const colors: Record<string, { c: string; b: string }> = {
    CRITICAL: { c: "#ef4444", b: "rgba(239,68,68,0.12)" },
    HIGH:     { c: "#f97316", b: "rgba(249,115,22,0.12)" },
    ELEVATED: { c: "#f59e0b", b: "rgba(245,158,11,0.12)" },
    WATCH:    { c: "#3b82f6", b: "rgba(59,130,246,0.1)" },
    LOW:      { c: "#475569", b: "rgba(71,85,105,0.08)" },
  };
  const cfg = colors[label];
  if (label === "LOW" && score === 0) return null;
  return (
    <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.1em", padding: "1px 5px", border: `1px solid ${cfg.c}40`, color: cfg.c, background: cfg.b, borderRadius: 2 }}>
      {label}
    </span>
  );
}

function formatRelTime(iso?: string) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function SignalList({ page, sources, loading, protocol, onLoadMore, onSearch, onCategoryFilter, onRegionFilter, onSeverityFilter, onPageSizeChange, pageSize, searchQ, categoryFilter, regionFilter, severityFilter }: Props) {
  const [selected, setSelected] = useState<Signal | null>(null);

  const categories = [...new Set(sources.map((s) => s.category).filter(Boolean))] as string[];
  const regions = [...new Set(sources.map((s) => s.region).filter(Boolean))] as string[];
  const signals = page?.data ?? [];
  const total = page?.total ?? 0;

  function exportCsv() {
    const headers = ["title", "source", "category", "region", "severity", "published_at", "url", "priority_score", "tags"];
    const rows = signals.map((s) => [
      `"${(s.title || "").replace(/"/g, '""')}"`,
      `"${(s.source_name || "").replace(/"/g, '""')}"`,
      s.category || "", s.region || "",
      severityLabel(s.priority_score),
      s.published_at || "", s.url || "",
      s.priority_score,
      (s.tags || []).join(";"),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `signals_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <>
      <SignalDrawer signal={selected} onClose={() => setSelected(null)} />

      {/* Filter bar */}
      <div style={{ padding: "10px 16px", borderBottom: "1px solid #1e2535", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <input value={searchQ} onChange={(e) => onSearch(e.target.value)} placeholder="Search signals…" style={{ width: 180, fontSize: 11 }} />
        <select value={categoryFilter} onChange={(e) => onCategoryFilter(e.target.value)} style={{ fontSize: 11, width: "auto" }}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={regionFilter} onChange={(e) => onRegionFilter(e.target.value)} style={{ fontSize: 11, width: "auto" }}>
          <option value="">All regions</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={severityFilter} onChange={(e) => onSeverityFilter(e.target.value)} style={{ fontSize: 11, width: "auto" }}>
          <option value="">All severity</option>
          <option value="critical">Critical (70+)</option>
          <option value="high">High (50+)</option>
          <option value="elevated">Elevated (20+)</option>
          <option value="watch">Watch (1+)</option>
          <option value="low">Low / Unscored</option>
        </select>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <select value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))} style={{ fontSize: 11, width: "auto" }}>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
          <button className="btn" style={{ fontSize: 9, padding: "3px 10px" }} onClick={exportCsv}>↓ CSV</button>
        </div>
      </div>

      {/* Count line */}
      <div style={{ padding: "5px 16px", fontSize: 9, color: "#334155", borderBottom: "1px solid rgba(30,37,53,0.4)", display: "flex", gap: 16 }}>
        <span>Showing <strong style={{ color: "#475569" }}>{signals.length.toLocaleString()}</strong> of <strong style={{ color: "#475569" }}>{total.toLocaleString()}</strong> signals{protocol.id !== "all" && <span style={{ color: "#3b82f6", marginLeft: 6 }}>· {protocol.name}</span>}</span>
        {total > signals.length && <span style={{ color: "#334155" }}>Paginated — use Load More to see additional results.</span>}
      </div>

      {loading && signals.length === 0 ? (
        <div style={{ padding: "32px 16px", color: "#334155", textAlign: "center", fontSize: 12 }}>Loading…</div>
      ) : signals.length === 0 ? (
        <div style={{ padding: "40px 16px", color: "#475569", textAlign: "center" }}>
          <div style={{ fontSize: 28, marginBottom: 10, color: "#1e2535" }}>◌</div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
            {protocol.id !== "all" ? `No signals match ${protocol.name} yet.` : "No signals collected yet."}
          </div>
          <div style={{ fontSize: 11, color: "#334155" }}>
            {protocol.id !== "all" ? "Try switching to All Signals or another protocol." : "Click Collect Now to run the first collection."}
          </div>
        </div>
      ) : (
        <div>
          <table>
            <thead>
              <tr>
                <th style={{ width: "45%" }}>Signal</th>
                <th>Source</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Published</th>
                <th>Tags</th>
              </tr>
            </thead>
            <tbody>
              {signals.map((s) => (
                <tr key={s.id} onClick={() => setSelected(s)} style={{ cursor: "pointer" }}>
                  <td>
                    <div style={{ fontWeight: 500, color: "#e2e8f0", fontSize: 12, lineHeight: 1.4, marginBottom: 3 }}>
                      {s.url
                        ? <a href={s.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} style={{ color: "#e2e8f0", textDecoration: "none" }}>
                            {s.title.length > 80 ? s.title.slice(0, 80) + "…" : s.title}
                          </a>
                        : (s.title.length > 80 ? s.title.slice(0, 80) + "…" : s.title)}
                    </div>
                    {s.summary && (
                      <div style={{ fontSize: 10, color: "#475569", lineHeight: 1.4 }}>
                        {s.summary.slice(0, 110)}{s.summary.length > 110 ? "…" : ""}
                      </div>
                    )}
                  </td>
                  <td style={{ fontSize: 10, color: "#64748b", whiteSpace: "nowrap" }}>{s.source_name}</td>
                  <td style={{ fontSize: 10, color: "#64748b" }}>{s.category || <span style={{ color: "#1e2535" }}>—</span>}</td>
                  <td><SeverityBadge score={s.priority_score} /></td>
                  <td style={{ fontSize: 10, color: "#475569", whiteSpace: "nowrap" }}>{formatRelTime(s.published_at)}</td>
                  <td>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                      {(s.tags || []).slice(0, 3).map((t) => <span key={t} className="tag" style={{ fontSize: 8 }}>{t}</span>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {signals.length < total && (
            <div style={{ padding: "12px 16px", borderTop: "1px solid #1e2535", display: "flex", alignItems: "center", gap: 12 }}>
              <button className="btn btn-primary" onClick={onLoadMore} disabled={loading}>
                {loading ? "⟳ Loading…" : `LOAD MORE  (${(total - signals.length).toLocaleString()} remaining)`}
              </button>
              <span style={{ fontSize: 10, color: "#334155" }}>{signals.length.toLocaleString()} / {total.toLocaleString()} shown</span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
