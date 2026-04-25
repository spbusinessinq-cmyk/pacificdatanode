import React, { useState } from "react";
import { Stats, Signal, Source } from "../api";

interface Props {
  stats: Stats | null;
  signals: Signal[];
  sources: Source[];
  open: boolean;
  onClose: () => void;
  inline?: boolean;
}

type Range = "24h" | "7d" | "all";

function pad(n: number, w = 2) { return String(n).padStart(w, "0"); }

function sev(score: number) {
  if (score >= 70) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 20) return "ELEVATED";
  if (score > 0) return "WATCH";
  return "LOW";
}

function buildTxt(stats: Stats | null, signals: Signal[], sources: Source[], range: Range, highPriorityOnly: boolean): string {
  const now = new Date();
  const failed = sources.filter((s) => s.last_status === "error");
  const topSignals = [...signals]
    .filter((s) => !highPriorityOnly || s.priority_score >= 50)
    .sort((a, b) => b.priority_score - a.priority_score)
    .slice(0, 15);
  const rangeLabel = range === "24h" ? "24 hours" : range === "7d" ? "7 days" : "all time";

  const exec = stats
    ? `Pacific Data Node collected ${range === "24h" ? stats.signalsLast24h : range === "7d" ? stats.signalsLast7d : stats.totalSignals} signals in the past ${rangeLabel} from ${stats.activeSources} active sources. Total indexed: ${stats.totalSignals.toLocaleString()}. Duplicates skipped last run: ${stats.duplicatesSkippedLastRun}. ${failed.length > 0 ? `${failed.length} source(s) require review: ${failed.map((s) => s.name).join(", ")}.` : "All sources reporting healthy."} Priority posture: ${(stats.priorityDistribution.critical + stats.priorityDistribution.high) > 10 ? "HIGH" : stats.priorityDistribution.elevated > 20 ? "ELEVATED" : "NORMAL"}.`
    : "Stats unavailable.";

  return [
    "╔════════════════════════════════════════════╗",
    "║  PACIFIC DATA NODE — PUBLIC SIGNAL BRIEF   ║",
    "╚════════════════════════════════════════════╝",
    "",
    `Generated:      ${now.toLocaleString()}`,
    `Range:          ${rangeLabel}`,
    `Signals:        ${stats?.totalSignals ?? "—"}`,
    `Active Sources: ${stats?.activeSources ?? "—"}`,
    `Error Sources:  ${stats?.sourcesError ?? "—"}`,
    `Posture:        ${(stats?.priorityDistribution.critical ?? 0) + (stats?.priorityDistribution.high ?? 0) > 10 ? "HIGH" : (stats?.priorityDistribution.elevated ?? 0) > 20 ? "ELEVATED" : "NORMAL"}`,
    "",
    "── 1. EXECUTIVE SIGNAL ─────────────────────",
    exec,
    "",
    "── 2. COLLECTION SUMMARY ───────────────────",
    `  Signals 24h           ${stats?.signalsLast24h ?? "—"}`,
    `  Signals 7d            ${stats?.signalsLast7d ?? "—"}`,
    `  Total signals         ${stats?.totalSignals ?? "—"}`,
    `  Active sources        ${stats?.activeSources ?? "—"}`,
    `  Healthy sources       ${stats?.sourcesHealthy ?? "—"}`,
    `  Error sources         ${stats?.sourcesError ?? "—"}`,
    `  Inserted last run     ${stats?.itemsInsertedLastRun ?? "—"}`,
    `  Duplicates skipped    ${stats?.duplicatesSkippedLastRun ?? "—"}`,
    `  CRITICAL signals      ${stats?.priorityDistribution.critical ?? "—"}`,
    `  HIGH signals          ${stats?.priorityDistribution.high ?? "—"}`,
    `  ELEVATED signals      ${stats?.priorityDistribution.elevated ?? "—"}`,
    "",
    "── 3. PRIORITY SIGNALS ─────────────────────",
    ...(topSignals.length === 0 ? ["No priority signals."] : topSignals.map((s, i) =>
      `${pad(i + 1)}. [${sev(s.priority_score)}] ${s.title.slice(0, 70)}${s.title.length > 70 ? "…" : ""}\n    ${s.source_name} | ${s.category ?? "—"} | ${s.published_at ? new Date(s.published_at).toLocaleString() : "—"}\n    ${s.url ?? ""}`
    )),
    "",
    "── 4. SOURCE HEALTH ────────────────────────",
    ...(sources.length === 0 ? ["No sources."] : sources.map((s) =>
      `  [${s.last_status === "healthy" ? " OK " : s.last_status === "error" ? "ERR " : "WARN"}] ${s.name}${s.last_error ? " — " + s.last_error : ""}`
    )),
    "",
    "── 5. CATEGORY BREAKDOWN ───────────────────",
    ...(stats?.categoryCounts ?? []).slice(0, 10).map((c) =>
      `  ${c.category.padEnd(22)} ${String(c.n).padStart(6)}`
    ),
    "",
    "── 6. OPERATOR NOTES ───────────────────────",
    exec,
    "",
    "── END OF BRIEF ────────────────────────────",
    `Pacific Data Node v1.0 | ${now.toISOString()}`,
  ].join("\n");
}

function SeverityBadge({ score }: { score: number }) {
  const s = sev(score);
  const c = s === "CRITICAL" ? "#ef4444" : s === "HIGH" ? "#f97316" : s === "ELEVATED" ? "#f59e0b" : "#3b82f6";
  if (score === 0) return null;
  return <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", border: `1px solid ${c}40`, color: c, background: `${c}12`, borderRadius: 2 }}>{s}</span>;
}

export default function BriefBuilder({ stats, signals, sources, open, onClose, inline = false }: Props) {
  const [range, setRange] = useState<Range>("24h");
  const [highPriorityOnly, setHighPriorityOnly] = useState(false);

  if (!open) return null;

  const now = new Date();
  const failed = sources.filter((s) => s.last_status === "error");
  const topSignals = [...signals]
    .filter((s) => !highPriorityOnly || s.priority_score >= 50)
    .sort((a, b) => b.priority_score - a.priority_score)
    .slice(0, 15);

  const rangeSignals = range === "24h" ? stats?.signalsLast24h : range === "7d" ? stats?.signalsLast7d : stats?.totalSignals;
  const postureColor = (stats?.priorityDistribution.critical ?? 0) + (stats?.priorityDistribution.high ?? 0) > 10 ? "#ef4444" : (stats?.priorityDistribution.elevated ?? 0) > 20 ? "#f59e0b" : "#22c55e";
  const posture = (stats?.priorityDistribution.critical ?? 0) + (stats?.priorityDistribution.high ?? 0) > 10 ? "HIGH" : (stats?.priorityDistribution.elevated ?? 0) > 20 ? "ELEVATED" : "NORMAL";

  const execSignal = stats
    ? `Pacific Data Node collected ${(rangeSignals ?? 0).toLocaleString()} signals in the past ${range === "24h" ? "24 hours" : range === "7d" ? "7 days" : "all time"} from ${stats.activeSources} active sources. Total indexed: ${stats.totalSignals.toLocaleString()}. ${failed.length > 0 ? `${failed.length} source(s) require review.` : "All sources reporting healthy."} Priority posture: `
    : "Stats unavailable.";

  function downloadTxt() {
    const txt = buildTxt(stats, signals, sources, range, highPriorityOnly);
    const blob = new Blob([txt], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pacific-brief-${now.toISOString().slice(0, 10)}.txt`;
    a.click();
  }

  function downloadJson() {
    const data = { generated: now.toISOString(), range, stats, signals: topSignals, sources };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pacific-brief-${now.toISOString().slice(0, 10)}.json`;
    a.click();
  }

  function copyBrief() {
    navigator.clipboard.writeText(buildTxt(stats, signals, sources, range, highPriorityOnly)).catch(() => {});
  }

  const inner = (
    <div className={inline ? undefined : "brief-modal"}>
        {/* Print header */}
        <div className="brief-header print-only" style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0.15em" }}>PACIFIC DATA NODE</div>
          <div style={{ fontSize: 14, letterSpacing: "0.1em", marginTop: 4 }}>PUBLIC SIGNAL BRIEF</div>
          <div style={{ fontSize: 11, marginTop: 8, color: "#666" }}>{now.toLocaleString()}</div>
        </div>

        {/* Screen header */}
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.12em", color: "#3b82f6" }}>◈ PUBLIC SIGNAL BRIEF</div>
            <div style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>Build watch protocols, collect source data, and generate printable briefs.</div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-primary" onClick={() => window.print()}>⎙ PRINT / PDF</button>
            <button className="btn" onClick={downloadTxt}>↓ TXT</button>
            <button className="btn" onClick={downloadJson}>↓ JSON</button>
            <button className="btn" onClick={copyBrief}>⎘ COPY</button>
            {!inline && <button className="btn btn-danger" onClick={onClose}>✕ CLOSE</button>}
          </div>
        </div>

        {/* Options row */}
        <div className="no-print" style={{ display: "flex", gap: 16, marginBottom: 20, padding: "12px 16px", background: "#161b25", borderRadius: 2, border: "1px solid #1e2535", flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <label style={{ marginBottom: 4 }}>Range</label>
            <div style={{ display: "flex", gap: 0, border: "1px solid #1e2535", borderRadius: 2, overflow: "hidden" }}>
              {([["24h", "Last 24h"], ["7d", "Last 7d"], ["all", "All Time"]] as [Range, string][]).map(([r, label]) => (
                <button key={r} onClick={() => setRange(r)} style={{ padding: "4px 12px", fontSize: 10, fontWeight: 700, cursor: "pointer", border: "none", fontFamily: "inherit", borderRight: r !== "all" ? "1px solid #1e2535" : "none", background: range === r ? "rgba(59,130,246,0.2)" : "#0f1117", color: range === r ? "#3b82f6" : "#475569" }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", marginBottom: 0, marginTop: 16 }}>
            <input type="checkbox" checked={highPriorityOnly} onChange={(e) => setHighPriorityOnly(e.target.checked)} style={{ width: "auto" }} />
            <span style={{ fontSize: 11, color: "#94a3b8" }}>High priority signals only</span>
          </label>
        </div>

        {/* Metrics grid */}
        <div className="brief-metrics">
          {[
            ["Range", range === "24h" ? "Last 24h" : range === "7d" ? "Last 7d" : "All Time"],
            ["Signals", rangeSignals?.toLocaleString() ?? "—"],
            ["Active Sources", stats?.activeSources ?? "—"],
            ["Healthy", stats?.sourcesHealthy ?? "—"],
            ["Error Sources", stats?.sourcesError ?? "—"],
            ["Inserted (run)", stats?.itemsInsertedLastRun?.toLocaleString() ?? "—"],
            ["Dupes Skipped", stats?.duplicatesSkippedLastRun?.toLocaleString() ?? "—"],
            ["CRITICAL", stats?.priorityDistribution.critical ?? "—"],
            ["HIGH", stats?.priorityDistribution.high ?? "—"],
            ["ELEVATED", stats?.priorityDistribution.elevated ?? "—"],
          ].map(([label, val]) => (
            <div key={String(label)} className="brief-metric">
              <div className="brief-metric-label">{label}</div>
              <div className="brief-metric-value">{val}</div>
            </div>
          ))}
        </div>

        <div className="brief-section">
          <div className="brief-section-title">1. Executive Signal</div>
          <p className="brief-prose">
            {execSignal}
            <span style={{ color: postureColor, fontWeight: 700 }}>{posture}</span>.
          </p>
        </div>

        <div className="brief-section">
          <div className="brief-section-title">2. Priority Signals {highPriorityOnly && <span style={{ fontSize: 9, color: "#f59e0b", marginLeft: 8 }}>HIGH+ ONLY</span>}</div>
          {topSignals.length === 0 ? (
            <div style={{ color: "#475569", fontSize: 12 }}>No {highPriorityOnly ? "high priority " : ""}signals matching current filters.</div>
          ) : (
            <table className="brief-table">
              <thead><tr><th>#</th><th>Title</th><th>Source</th><th>Severity</th><th>Published</th></tr></thead>
              <tbody>
                {topSignals.map((s, i) => (
                  <tr key={s.id}>
                    <td style={{ color: "#64748b" }}>{pad(i + 1)}</td>
                    <td>
                      {s.url
                        ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="brief-link">{s.title.slice(0, 85)}{s.title.length > 85 ? "…" : ""}</a>
                        : <>{s.title.slice(0, 85)}{s.title.length > 85 ? "…" : ""}</>}
                    </td>
                    <td style={{ whiteSpace: "nowrap", fontSize: 10 }}>{s.source_name}</td>
                    <td><SeverityBadge score={s.priority_score} /></td>
                    <td style={{ whiteSpace: "nowrap", fontSize: 10 }}>{s.published_at ? new Date(s.published_at).toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="brief-two-col">
          <div className="brief-section">
            <div className="brief-section-title">3. Category Breakdown</div>
            <table className="brief-table">
              <thead><tr><th>Category</th><th style={{ textAlign: "right" }}>Signals</th></tr></thead>
              <tbody>
                {(stats?.categoryCounts ?? []).map((c) => (
                  <tr key={c.category}><td>{c.category}</td><td style={{ textAlign: "right" }}>{c.n.toLocaleString()}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="brief-section">
            <div className="brief-section-title">4. Source Health</div>
            <table className="brief-table">
              <thead><tr><th>Source</th><th>Status</th><th style={{ textAlign: "right" }}>Signals</th></tr></thead>
              <tbody>
                {sources.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td style={{ color: s.last_status === "healthy" ? "#22c55e" : s.last_status === "error" ? "#ef4444" : "#f59e0b", fontSize: 10 }}>{s.last_status || "never"}</td>
                    <td style={{ textAlign: "right" }}>{s.signal_count ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="brief-section">
          <div className="brief-section-title">5. Operator Notes</div>
          <p className="brief-prose">
            {execSignal}<span style={{ fontWeight: 700 }}>{posture}</span>.
          </p>
          <p className="brief-prose" style={{ marginTop: 8 }}>
            Default public sources are loaded. Sources can be added, disabled, or replaced via the dashboard.
            Signal collection runs automatically every 5 minutes. Deduplication prevents repeated signals from being stored.
            Source packs are configurable. Signals are deduplicated and scored.
          </p>
        </div>
      </div>
  );

  if (inline) return inner;

  return (
    <div className="brief-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {inner}
    </div>
  );
}
