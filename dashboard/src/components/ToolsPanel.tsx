import React, { useState } from "react";
import { API } from "../api";

interface Props {
  onRefresh: () => void;
}

export default function ToolsPanel({ onRefresh }: Props) {
  const [clearInput, setClearInput] = useState("");
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<{ ok: boolean; [k: string]: unknown }>, label: string) {
    setBusy(key);
    setMsg(null);
    try {
      const res = await action();
      const detail = Object.entries(res)
        .filter(([k]) => k !== "ok")
        .map(([k, v]) => `${k}: ${v}`)
        .join(" · ");
      setMsg({ text: `${label}: ${detail || "done"}`, error: false });
      onRefresh();
    } catch (err: unknown) {
      setMsg({ text: (err as Error).message, error: true });
    } finally {
      setBusy(null);
    }
  }

  async function handleClear() {
    if (clearInput !== "CLEAR") {
      setMsg({ text: "Type CLEAR to confirm", error: true });
      return;
    }
    setBusy("clear");
    setMsg(null);
    try {
      const res = await API.clearSignals();
      setMsg({ text: `Cleared ${res.deleted} signals`, error: false });
      setClearInput("");
      onRefresh();
    } catch (err: unknown) {
      setMsg({ text: (err as Error).message, error: true });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ padding: "16px" }}>
      {msg && (
        <div style={{ marginBottom: 12, padding: "8px 12px", background: msg.error ? "rgba(239,68,68,0.08)" : "rgba(34,197,94,0.08)", border: `1px solid ${msg.error ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.2)"}`, borderRadius: 2, fontSize: 11, color: msg.error ? "#ef4444" : "#22c55e" }}>
          {msg.text}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8, marginBottom: 20 }}>
        <ToolBtn label="↺ Reset Default Sources" desc="Restore any missing default public sources" busy={busy === "reset"}
          onClick={() => run("reset", API.resetDefaults, "Reset Defaults")} />
        <ToolBtn label="⬡ Disable Error Sources" desc="Disable all sources currently in error state" busy={busy === "disable"}
          onClick={() => run("disable", API.disableErrorSources, "Disable Errors")} />
        <ToolBtn label="↻ Retry Error Sources" desc="Clear error state and re-enable for next collection" busy={busy === "retry"}
          onClick={() => run("retry", API.retryErrorSources, "Retry Errors")} />
      </div>

      <div style={{ borderTop: "1px solid #1e2535", paddingTop: 16 }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#ef4444", marginBottom: 8 }}>
          ⚠ Destructive Operations
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div>
            <label style={{ fontSize: 9, color: "#475569", marginBottom: 4, display: "block" }}>Type CLEAR to confirm</label>
            <input
              value={clearInput}
              onChange={(e) => setClearInput(e.target.value)}
              placeholder="CLEAR"
              style={{ width: 140, fontFamily: "monospace" }}
            />
          </div>
          <button
            className="btn btn-danger"
            onClick={handleClear}
            disabled={busy === "clear"}
            style={{ marginTop: 16 }}
          >
            {busy === "clear" ? "CLEARING…" : "🗑 CLEAR ALL SIGNALS"}
          </button>
          <span style={{ fontSize: 10, color: "#334155", maxWidth: 200, marginTop: 14 }}>
            Permanently deletes all collected signals. Sources are not affected.
          </span>
        </div>
      </div>
    </div>
  );
}

function ToolBtn({ label, desc, busy, onClick }: { label: string; desc: string; busy: boolean; onClick: () => void }) {
  return (
    <div style={{ padding: "12px", background: "#161b25", border: "1px solid #1e2535", borderRadius: 2 }}>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 6 }}>{desc}</div>
      <button className="btn" style={{ width: "100%", fontSize: 10 }} onClick={onClick} disabled={busy}>
        {busy ? "…" : label}
      </button>
    </div>
  );
}
