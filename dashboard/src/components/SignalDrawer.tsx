import React, { useState } from "react";
import { Signal } from "../api";

interface Props {
  signal: Signal | null;
  onClose: () => void;
}

function SeverityBadge({ score }: { score: number }) {
  if (score >= 70) return <span style={{ padding: "2px 8px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)", color: "#ef4444", borderRadius: 2, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>CRITICAL</span>;
  if (score >= 50) return <span style={{ padding: "2px 8px", background: "rgba(249,115,22,0.15)", border: "1px solid rgba(249,115,22,0.4)", color: "#f97316", borderRadius: 2, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>HIGH</span>;
  if (score >= 20) return <span style={{ padding: "2px 8px", background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.4)", color: "#f59e0b", borderRadius: 2, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>ELEVATED</span>;
  if (score > 0)   return <span style={{ padding: "2px 8px", background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", color: "#3b82f6", borderRadius: 2, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>WATCH</span>;
  return <span style={{ padding: "2px 8px", background: "rgba(71,85,105,0.15)", border: "1px solid rgba(71,85,105,0.3)", color: "#64748b", borderRadius: 2, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>LOW</span>;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 12, padding: "6px 0", borderBottom: "1px solid rgba(30,37,53,0.5)" }}>
      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#475569", minWidth: 100 }}>{label}</span>
      <span style={{ fontSize: 12, color: "#94a3b8", flex: 1 }}>{value}</span>
    </div>
  );
}

export default function SignalDrawer({ signal, onClose }: Props) {
  const [rawOpen, setRawOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!signal) return null;

  function copySignal() {
    const text = `${signal!.title}\n${signal!.url || ""}\nSource: ${signal!.source_name}\nCategory: ${signal!.category || "—"}\nPublished: ${signal!.published_at || "—"}\nPriority: ${signal!.priority_score}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <>
      <div
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }}
        onClick={onClose}
      />
      <div style={{
        position: "fixed",
        top: 0,
        right: 0,
        width: "min(520px, 100vw)",
        height: "100vh",
        background: "#0f1117",
        borderLeft: "1px solid #1e2535",
        zIndex: 201,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #1e2535", background: "#161b25", flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 6 }}>
                Signal Detail
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", lineHeight: 1.4 }}>
                {signal.title}
              </div>
            </div>
            <button
              onClick={onClose}
              style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 18, padding: 0, fontFamily: "inherit", flexShrink: 0 }}
            >
              ✕
            </button>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <SeverityBadge score={signal.priority_score} />
            {signal.category && (
              <span style={{ padding: "2px 8px", background: "rgba(30,37,53,0.8)", border: "1px solid #1e2535", color: "#64748b", borderRadius: 2, fontSize: 10, letterSpacing: "0.06em" }}>
                {signal.category}
              </span>
            )}
            {signal.region && (
              <span style={{ padding: "2px 8px", background: "rgba(30,37,53,0.8)", border: "1px solid #1e2535", color: "#64748b", borderRadius: 2, fontSize: 10, letterSpacing: "0.06em" }}>
                {signal.region}
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          {signal.summary && (
            <div style={{ marginBottom: 16, padding: "12px 14px", background: "#161b25", borderRadius: 2, border: "1px solid #1e2535" }}>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#475569", marginBottom: 6 }}>Summary</div>
              <p style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.6, margin: 0 }}>{signal.summary}</p>
            </div>
          )}

          <Row label="Source" value={signal.source_name} />
          <Row label="Priority Score" value={<SeverityBadge score={signal.priority_score} />} />
          <Row label="Category" value={signal.category || "—"} />
          <Row label="Region" value={signal.region || "—"} />
          <Row label="Published" value={signal.published_at ? new Date(signal.published_at).toLocaleString() : "—"} />
          <Row label="Fetched" value={new Date(signal.fetched_at).toLocaleString()} />
          {signal.tags && signal.tags.length > 0 && (
            <Row label="Tags" value={
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {signal.tags.map((t) => (
                  <span key={t} className="tag">{t}</span>
                ))}
              </div>
            } />
          )}
          {signal.url && (
            <Row label="Original Link" value={
              <a href={signal.url} target="_blank" rel="noopener noreferrer"
                style={{ color: "#3b82f6", fontSize: 11, wordBreak: "break-all" }}>
                {signal.url}
              </a>
            } />
          )}

          {signal.raw && (
            <div style={{ marginTop: 16 }}>
              <button
                onClick={() => setRawOpen(!rawOpen)}
                style={{ background: "none", border: "1px solid #1e2535", color: "#475569", cursor: "pointer", fontSize: 10, padding: "4px 10px", borderRadius: 2, fontFamily: "inherit", letterSpacing: "0.08em" }}
              >
                {rawOpen ? "▼ HIDE RAW" : "▶ SHOW RAW JSON"}
              </button>
              {rawOpen && (
                <pre style={{ marginTop: 8, padding: 12, background: "#161b25", border: "1px solid #1e2535", borderRadius: 2, fontSize: 10, color: "#64748b", overflow: "auto", maxHeight: 200 }}>
                  {JSON.stringify(signal.raw, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div style={{ padding: "12px 20px", borderTop: "1px solid #1e2535", background: "#161b25", display: "flex", gap: 8, flexWrap: "wrap", flexShrink: 0 }}>
          {signal.url && (
            <a href={signal.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ textDecoration: "none", fontSize: 10 }}>
              ↗ OPEN SOURCE
            </a>
          )}
          <button className="btn" onClick={copySignal} style={{ fontSize: 10 }}>
            {copied ? "✓ COPIED" : "⎘ COPY SIGNAL"}
          </button>
          <button className="btn" onClick={onClose} style={{ fontSize: 10, marginLeft: "auto" }}>
            ✕ CLOSE
          </button>
        </div>
      </div>
    </>
  );
}
