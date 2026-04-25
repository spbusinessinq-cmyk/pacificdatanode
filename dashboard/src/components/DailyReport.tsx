import React, { useState } from "react";
import { Stats, Signal, Source } from "../api";

interface Props {
  stats: Stats | null;
  signals: Signal[];
  sources: Source[];
}

function pad(n: number, w = 2) { return String(n).padStart(w, "0"); }

function buildTxtReport(stats: Stats | null, signals: Signal[], sources: Source[]): string {
  const now = new Date();
  const failed = sources.filter((s) => s.last_status === "error");
  const healthy = sources.filter((s) => s.last_status === "healthy");
  const topCats = stats?.categoryCounts.slice(0, 5).map((c) => `${c.category} (${c.n})`).join(", ") || "—";
  const topTags = stats?.topTags.slice(0, 8).map((t) => `${t.tag} (${t.n})`).join(", ") || "—";
  const topSignals = [...signals].sort((a, b) => b.priority_score - a.priority_score).slice(0, 10);

  const operatorNote = stats
    ? `Pacific Data Node collected ${stats.signalsLast24h} signal${stats.signalsLast24h !== 1 ? "s" : ""} in the past 24 hours across ${stats.activeSources} active public source${stats.activeSources !== 1 ? "s" : ""}. Total signal database: ${stats.totalSignals} entries. Duplicates skipped last run: ${stats.duplicatesSkippedLastRun}. ${failed.length > 0 ? `${failed.length} source${failed.length !== 1 ? "s" : ""} require review: ${failed.map((s) => s.name).join(", ")}.` : "All sources reporting healthy or warned."} Strongest categories: ${topCats}.`
    : "Stats unavailable.";

  const lines = [
    "╔══════════════════════════════════════════════════════╗",
    "║        PACIFIC DATA NODE                              ║",
    "║        PUBLIC SIGNAL BRIEF                            ║",
    "╚══════════════════════════════════════════════════════╝",
    "",
    `Generated:              ${now.toLocaleString()}`,
    `Sources Active:         ${stats?.activeSources ?? "—"}`,
    `Sources Healthy:        ${stats?.sourcesHealthy ?? "—"}`,
    `Sources Error:          ${stats?.sourcesError ?? "—"}`,
    `Signals Last 24h:       ${stats?.signalsLast24h ?? "—"}`,
    `Signals Last 7d:        ${stats?.signalsLast7d ?? "—"}`,
    `Signals Last 30d:       ${stats?.signalsLast30d ?? "—"}`,
    `Total Signals:          ${stats?.totalSignals ?? "—"}`,
    `Inserted Last Run:      ${stats?.itemsInsertedLastRun ?? "—"}`,
    `Duplicates Skipped:     ${stats?.duplicatesSkippedLastRun ?? "—"}`,
    `Failed Sources:         ${failed.length}`,
    "",
    "── 1. EXECUTIVE SIGNAL ─────────────────────────────────",
    operatorNote,
    "",
    "── 2. COLLECTION METRICS ───────────────────────────────",
    `  Signals 24h          ${stats?.signalsLast24h ?? "—"}`,
    `  Signals 7d           ${stats?.signalsLast7d ?? "—"}`,
    `  Signals 30d          ${stats?.signalsLast30d ?? "—"}`,
    `  Total signals        ${stats?.totalSignals ?? "—"}`,
    `  Active sources       ${stats?.activeSources ?? "—"}`,
    `  Healthy sources      ${stats?.sourcesHealthy ?? "—"}`,
    `  Error sources        ${stats?.sourcesError ?? "—"}`,
    `  Inserted last run    ${stats?.itemsInsertedLastRun ?? "—"}`,
    `  Duplicates skipped   ${stats?.duplicatesSkippedLastRun ?? "—"}`,
    "",
    "── 3. SOURCE HEALTH ────────────────────────────────────",
    ...(sources.length === 0 ? ["No sources."] : sources.map((s) =>
      `${s.last_status === "healthy" ? "[  OK  ]" : s.last_status === "error" ? "[ ERR  ]" : "[ WARN ]"} ${s.name}${s.last_error ? " — " + s.last_error : ""}`
    )),
    "",
    "── 4. TOP SIGNALS (PRIORITY) ───────────────────────────",
    ...(topSignals.length === 0 ? ["No signals."] : topSignals.map((s, i) =>
      `${pad(i + 1)}. [P${s.priority_score}] ${s.title.slice(0, 68)}${s.title.length > 68 ? "…" : ""}\n    ${s.source_name} | ${s.category ?? "—"} | ${s.published_at ? new Date(s.published_at).toLocaleString() : "—"}\n    ${s.url ?? ""}`
    )),
    "",
    "── 5. CATEGORY BREAKDOWN ───────────────────────────────",
    ...(stats?.categoryCounts.slice(0, 12) ?? []).map((c) =>
      `  ${c.category.padEnd(22)} ${String(c.n).padStart(5)} signals`
    ),
    "",
    "── 6. TOP SOURCES BY SIGNAL COUNT ─────────────────────",
    ...(stats?.topSourcesBySignals ?? []).map((s) =>
      `  ${s.name.padEnd(30)} ${String(s.n).padStart(5)}`
    ),
    "",
    "── 7. TOP TAGS ─────────────────────────────────────────",
    topTags,
    "",
    "── 8. OPERATOR NOTES ───────────────────────────────────",
    operatorNote,
    "",
    "── END OF BRIEF ────────────────────────────────────────",
    `Pacific Data Node v1.0 | ${now.toISOString()}`,
  ];

  return lines.join("\n");
}

function BriefModal({ stats, signals, sources, onClose }: Props & { onClose: () => void }) {
  const now = new Date();
  const failed = sources.filter((s) => s.last_status === "error");
  const topSignals = [...signals].sort((a, b) => b.priority_score - a.priority_score).slice(0, 10);

  const operatorNote = stats
    ? `Pacific Data Node collected ${stats.signalsLast24h} signal${stats.signalsLast24h !== 1 ? "s" : ""} in the past 24 hours from ${stats.activeSources} active public source${stats.activeSources !== 1 ? "s" : ""}. Total signal database: ${stats.totalSignals} entries. Duplicates skipped last run: ${stats.duplicatesSkippedLastRun}. ${failed.length > 0 ? `${failed.length} source${failed.length !== 1 ? "s" : ""} require review: ${failed.map((s) => s.name).join(", ")}.` : "All sources reporting healthy."} Top categories: ${stats.categoryCounts.slice(0, 3).map((c) => c.category).join(", ")}.`
    : "Stats unavailable.";

  function downloadTxt() {
    const txt = buildTxtReport(stats, signals, sources);
    const blob = new Blob([txt], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pacific-brief-${now.toISOString().slice(0, 10)}.txt`;
    a.click();
  }

  function downloadJson() {
    const data = { generated: now.toISOString(), stats, signals: signals.slice(0, 200), sources };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pacific-brief-${now.toISOString().slice(0, 10)}.json`;
    a.click();
  }

  function copyBrief() {
    navigator.clipboard.writeText(buildTxtReport(stats, signals, sources)).catch(() => {});
  }

  return (
    <div className="brief-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="brief-modal">
        {/* Print header */}
        <div className="brief-header print-only" style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0.15em" }}>PACIFIC DATA NODE</div>
          <div style={{ fontSize: 14, letterSpacing: "0.1em", marginTop: 4 }}>PUBLIC SIGNAL BRIEF</div>
          <div style={{ fontSize: 11, marginTop: 8, color: "#666" }}>{now.toLocaleString()}</div>
        </div>

        {/* Screen header */}
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 8 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.12em", color: "#3b82f6" }}>◈ PUBLIC SIGNAL BRIEF</div>
            <div style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>{now.toLocaleString()}</div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-primary" onClick={() => window.print()}>⎙ PRINT / SAVE PDF</button>
            <button className="btn" onClick={downloadTxt}>↓ TXT</button>
            <button className="btn" onClick={downloadJson}>↓ JSON</button>
            <button className="btn" onClick={copyBrief}>⎘ COPY</button>
            <button className="btn btn-danger" onClick={onClose}>✕ CLOSE</button>
          </div>
        </div>

        {/* Metric summary grid */}
        <div className="brief-metrics">
          {[
            ["Sources Active",    stats?.activeSources ?? "—"],
            ["Sources Healthy",   stats?.sourcesHealthy ?? "—"],
            ["Sources Error",     stats?.sourcesError ?? "—"],
            ["Signals 24h",       stats?.signalsLast24h?.toLocaleString() ?? "—"],
            ["Signals 7d",        stats?.signalsLast7d?.toLocaleString() ?? "—"],
            ["Signals 30d",       stats?.signalsLast30d?.toLocaleString() ?? "—"],
            ["Total Signals",     stats?.totalSignals?.toLocaleString() ?? "—"],
            ["Inserted Last Run", stats?.itemsInsertedLastRun?.toLocaleString() ?? "—"],
            ["Duplicates Skipped",stats?.duplicatesSkippedLastRun?.toLocaleString() ?? "—"],
            ["Failed Sources",    String(failed.length)],
          ].map(([label, val]) => (
            <div key={String(label)} className="brief-metric">
              <div className="brief-metric-label">{label}</div>
              <div className="brief-metric-value">{val}</div>
            </div>
          ))}
        </div>

        <div className="brief-section">
          <div className="brief-section-title">1. Executive Signal</div>
          <p className="brief-prose">{operatorNote}</p>
        </div>

        <div className="brief-section">
          <div className="brief-section-title">2. Source Health</div>
          <table className="brief-table">
            <thead>
              <tr><th>Source</th><th>Category</th><th>Status</th><th>Signals</th><th>Last Error</th></tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.category ?? "—"}</td>
                  <td style={{ color: s.last_status === "healthy" ? "#22c55e" : s.last_status === "error" ? "#ef4444" : "#f59e0b" }}>
                    {s.last_status ?? "never checked"}
                  </td>
                  <td style={{ textAlign: "right" }}>{s.signal_count ?? 0}</td>
                  <td style={{ color: "#ef4444", fontSize: 10 }}>{s.last_error ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="brief-section">
          <div className="brief-section-title">3. Top Signals by Priority</div>
          <table className="brief-table">
            <thead>
              <tr><th>#</th><th>Title</th><th>Source</th><th>Category</th><th>Published</th><th>Priority</th></tr>
            </thead>
            <tbody>
              {topSignals.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ color: "#64748b" }}>{pad(i + 1)}</td>
                  <td>
                    {s.url
                      ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="brief-link">{s.title.slice(0, 90)}{s.title.length > 90 ? "…" : ""}</a>
                      : <>{s.title.slice(0, 90)}{s.title.length > 90 ? "…" : ""}</>}
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>{s.source_name}</td>
                  <td>{s.category ?? "—"}</td>
                  <td style={{ whiteSpace: "nowrap", fontSize: 10 }}>{s.published_at ? new Date(s.published_at).toLocaleDateString() : "—"}</td>
                  <td style={{ textAlign: "center" }}>
                    {s.priority_score > 0 && (
                      <span style={{ fontSize: 10, padding: "1px 5px", border: `1px solid ${s.priority_score >= 50 ? "#ef4444" : "#f59e0b"}`, color: s.priority_score >= 50 ? "#ef4444" : "#f59e0b", borderRadius: 2 }}>
                        P{s.priority_score}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="brief-two-col">
          <div className="brief-section">
            <div className="brief-section-title">4. Category Breakdown</div>
            <table className="brief-table">
              <thead><tr><th>Category</th><th style={{ textAlign: "right" }}>Signals</th></tr></thead>
              <tbody>
                {(stats?.categoryCounts ?? []).map((c) => (
                  <tr key={c.category}>
                    <td>{c.category}</td>
                    <td style={{ textAlign: "right" }}>{c.n.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="brief-section">
            <div className="brief-section-title">5. Top Sources</div>
            <table className="brief-table">
              <thead><tr><th>Source</th><th style={{ textAlign: "right" }}>Signals</th></tr></thead>
              <tbody>
                {(stats?.topSourcesBySignals ?? []).map((s) => (
                  <tr key={s.name}>
                    <td>{s.name}</td>
                    <td style={{ textAlign: "right" }}>{s.n.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="brief-section">
          <div className="brief-section-title">6. Operator Notes</div>
          <p className="brief-prose">{operatorNote}</p>
          <p className="brief-prose" style={{ marginTop: 8 }}>
            Default public sources are loaded. Sources can be added, disabled, or replaced via the dashboard.
            Signal collection runs every {Math.round(300 / 60)} minutes. Deduplication prevents repeated signals from being stored.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function DailyReport({ stats, signals, sources }: Props) {
  const [open, setOpen] = useState(false);

  function exportStats() {
    const blob = new Blob([JSON.stringify(stats, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pacific-stats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  }

  return (
    <>
      <div className="panel" style={{ margin: "0 24px 24px" }}>
        <div className="panel-title">Signal Brief &amp; Exports</div>
        <div style={{ padding: "12px 16px", display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button className="btn btn-primary" onClick={() => setOpen(true)}>
            ◈ GENERATE BRIEF
          </button>
          <button className="btn" onClick={exportStats}>
            ↓ EXPORT STATS JSON
          </button>
        </div>
      </div>

      {open && (
        <BriefModal
          stats={stats}
          signals={signals}
          sources={sources}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
