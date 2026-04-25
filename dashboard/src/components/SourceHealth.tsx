import React, { useState } from "react";
import { Source, API } from "../api";

interface Props {
  sources: Source[];
  onRefresh: () => void;
}

type SourceFilter = "all" | "default" | "custom";

function friendlyError(raw: string): string {
  if (/getaddrinfo ENOTFOUND/i.test(raw)) {
    const host = raw.match(/ENOTFOUND\s+(\S+)/)?.[1] ?? "host";
    return `DNS lookup failed for ${host}`;
  }
  if (/ECONNREFUSED/i.test(raw)) {
    const addr = raw.match(/ECONNREFUSED\s+(\S+)/)?.[1] ?? "server";
    return `Connection refused by ${addr}`;
  }
  if (/ETIMEDOUT/i.test(raw) || /network timeout/i.test(raw)) return "Connection timed out";
  if (/ECONNRESET/i.test(raw)) return "Connection reset by remote server";
  if (/CERT_|SSL|TLS/i.test(raw)) return "TLS/certificate error";
  if (/HTTP 301/.test(raw)) return "HTTP 301 – moved permanently";
  if (/HTTP 302/.test(raw)) return "HTTP 302 – temporarily redirected";
  if (/HTTP 403/.test(raw)) return "HTTP 403 – access forbidden";
  if (/HTTP 404/.test(raw)) return "HTTP 404 – not found";
  if (/HTTP 429/.test(raw)) return "HTTP 429 – rate limited";
  if (/HTTP 5/.test(raw)) {
    const code = raw.match(/HTTP (5\d\d)/)?.[1] ?? "5xx";
    return `HTTP ${code} – server error`;
  }
  if (/HTTP (\d{3})/.test(raw)) {
    const code = raw.match(/HTTP (\d{3})/)?.[1];
    return `HTTP ${code} error`;
  }
  return raw;
}

function StatusPill({ status }: { status?: string }) {
  const s = status || "never_checked";
  return (
    <span className={`status-pill status-${s}`}>
      <span className={`dot dot-${s === "healthy" ? "green" : s === "warning" ? "amber" : s === "error" ? "red" : "gray"}`} />
      {s.replace("_", " ")}
    </span>
  );
}

export default function SourceHealth({ sources, onRefresh }: Props) {
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<SourceFilter>("all");

  const filtered = sources.filter((s) => {
    if (filter === "default") return s.is_default;
    if (filter === "custom") return !s.is_default;
    return true;
  });

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete source "${name}" and all its signals?`)) return;
    setDeleting(id);
    try {
      await API.deleteSource(id);
      onRefresh();
    } catch (err: unknown) {
      alert(`Error: ${(err as Error).message}`);
    } finally {
      setDeleting(null);
    }
  }

  async function handleToggle(source: Source) {
    setToggling(source.id);
    try {
      await API.updateSource(source.id, { active: !source.active });
      onRefresh();
    } catch (err: unknown) {
      alert(`Error: ${(err as Error).message}`);
    } finally {
      setToggling(null);
    }
  }

  async function handleResetDefaults() {
    setResetting(true);
    setResetMsg(null);
    try {
      const res = await API.resetDefaults();
      setResetMsg(res.message);
      onRefresh();
    } catch (err: unknown) {
      setResetMsg(`Error: ${(err as Error).message}`);
    } finally {
      setResetting(false);
    }
  }

  const defaultCount = sources.filter((s) => s.is_default).length;
  const customCount = sources.filter((s) => !s.is_default).length;

  return (
    <div className="panel" style={{ margin: "0 24px 12px" }}>
      {/* Header row with filter + tools */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, padding: "10px 16px", borderBottom: "1px solid #1e2535" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#475569" }}>
            Source Health
          </span>
          <span style={{ fontSize: 10, color: "#334155" }}>— {filtered.length} of {sources.length}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Source filter tabs */}
          <div style={{ display: "flex", border: "1px solid #1e2535", borderRadius: 2, overflow: "hidden" }}>
            {(["all", "default", "custom"] as SourceFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: "4px 10px",
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                  border: "none",
                  borderRight: f !== "custom" ? "1px solid #1e2535" : "none",
                  background: filter === f ? "rgba(59,130,246,0.15)" : "#0f1117",
                  color: filter === f ? "#3b82f6" : "#475569",
                  fontFamily: "inherit",
                  transition: "all 0.1s",
                }}
              >
                {f === "all" ? `All (${sources.length})` : f === "default" ? `Default (${defaultCount})` : `Custom (${customCount})`}
              </button>
            ))}
          </div>

          {/* Reset defaults button */}
          <button
            className="btn"
            style={{ fontSize: 9, padding: "4px 10px" }}
            onClick={handleResetDefaults}
            disabled={resetting}
          >
            {resetting ? "⟳ RESTORING..." : "↺ RESET DEFAULTS"}
          </button>
        </div>
      </div>

      {resetMsg && (
        <div style={{ padding: "6px 16px", fontSize: 11, color: resetMsg.startsWith("Error") ? "#ef4444" : "#22c55e", borderBottom: "1px solid #1e2535" }}>
          {resetMsg}
        </div>
      )}

      {filtered.length === 0 ? (
        <div style={{ padding: "24px 16px", color: "#475569", textAlign: "center", fontSize: 12 }}>
          {sources.length === 0
            ? "No sources configured. Add a public RSS source or click Reset Defaults."
            : `No ${filter} sources found.`}
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Region</th>
                <th>Type</th>
                <th>Status</th>
                <th>Last Checked</th>
                <th>Signals</th>
                <th>Last Error</th>
                <th>Active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ color: "#e2e8f0", fontWeight: 500, fontSize: 12 }}>{s.name}</span>
                      {s.is_default && (
                        <span style={{ fontSize: 8, padding: "1px 4px", background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)", color: "#93c5fd", borderRadius: 2, letterSpacing: "0.06em" }}>
                          DEFAULT
                        </span>
                      )}
                    </div>
                    <a href={s.url} target="_blank" rel="noopener noreferrer"
                      style={{ fontSize: 10, color: "#3b82f6", textDecoration: "none", opacity: 0.7 }}>
                      {s.url.length > 45 ? s.url.slice(0, 45) + "…" : s.url}
                    </a>
                  </td>
                  <td>{s.category || <span style={{ color: "#334155" }}>—</span>}</td>
                  <td>{s.region || <span style={{ color: "#334155" }}>—</span>}</td>
                  <td>
                    <span style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#64748b" }}>
                      {s.type}
                    </span>
                  </td>
                  <td><StatusPill status={s.last_status} /></td>
                  <td style={{ fontSize: 11, color: "#64748b" }}>
                    {s.last_checked ? new Date(s.last_checked).toLocaleString() : "Never"}
                  </td>
                  <td style={{ color: "#94a3b8", textAlign: "right" }}>
                    {s.signal_count ?? 0}
                  </td>
                  <td style={{ maxWidth: 200, fontSize: 11, color: "#ef4444" }}>
                    {s.last_error ? (() => {
                      const msg = friendlyError(s.last_error);
                      return (
                        <span title={s.last_error}>
                          {msg.length > 55 ? msg.slice(0, 55) + "…" : msg}
                        </span>
                      );
                    })() : <span style={{ color: "#334155" }}>—</span>}
                  </td>
                  <td>
                    <button
                      className={`btn ${s.active ? "btn-green" : ""}`}
                      style={{ padding: "3px 10px", fontSize: 10 }}
                      onClick={() => handleToggle(s)}
                      disabled={toggling === s.id}
                    >
                      {s.active ? "ON" : "OFF"}
                    </button>
                  </td>
                  <td>
                    <button
                      className="btn btn-danger"
                      style={{ padding: "3px 10px", fontSize: 10 }}
                      onClick={() => handleDelete(s.id, s.name)}
                      disabled={deleting === s.id}
                    >
                      DEL
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
