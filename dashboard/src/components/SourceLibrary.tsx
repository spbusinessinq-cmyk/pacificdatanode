import React, { useState } from "react";
import { Source, API } from "../api";

interface Props {
  sources: Source[];
  onRefresh: () => void;
}

type Tab = "active" | "all" | "error" | "review" | "default" | "custom";

function friendlyError(raw: string): string {
  if (/getaddrinfo ENOTFOUND/i.test(raw)) return "DNS lookup failed";
  if (/ECONNREFUSED/i.test(raw)) return "Connection refused";
  if (/ETIMEDOUT|network timeout/i.test(raw)) return "Connection timed out";
  if (/ECONNRESET/i.test(raw)) return "Connection reset";
  if (/CERT_|SSL|TLS/i.test(raw)) return "TLS/certificate error";
  if (/HTTP 403/.test(raw)) return "Forbidden (403)";
  if (/HTTP 404/.test(raw)) return "Not found (404)";
  if (/HTTP 429/.test(raw)) return "Rate limited (429)";
  if (/HTTP 5/.test(raw)) { const c = raw.match(/HTTP (5\d\d)/)?.[1] ?? "5xx"; return `Server error (${c})`; }
  if (/Invalid character|parse error/i.test(raw)) return "Invalid feed format";
  if (raw.length > 60) return raw.slice(0, 60) + "…";
  return raw;
}

function StatusDot({ status }: { status?: string }) {
  const colors: Record<string, string> = {
    healthy:      "#22c55e",
    warning:      "#f59e0b",
    error:        "#ef4444",
    needs_review: "#6366f1",
  };
  return <span style={{ width: 7, height: 7, borderRadius: "50%", background: colors[status || ""] || "#475569", display: "inline-block", flexShrink: 0 }} />;
}

function statusColor(s?: string): string {
  if (s === "healthy")      return "#22c55e";
  if (s === "error")        return "#ef4444";
  if (s === "needs_review") return "#6366f1";
  if (s === "warning")      return "#f59e0b";
  return "#475569";
}

function statusLabel(s?: string): string {
  if (s === "needs_review") return "review";
  return s || "never";
}

const TABS: { id: Tab; label: string }[] = [
  { id: "active",  label: "Active" },
  { id: "error",   label: "Errors" },
  { id: "review",  label: "Review" },
  { id: "default", label: "Default" },
  { id: "custom",  label: "Custom" },
  { id: "all",     label: "All" },
];

export default function SourceLibrary({ sources, onRefresh }: Props) {
  const [tab, setTab] = useState<Tab>("active");
  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", url: "", type: "rss", category: "", region: "", active: true });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const tabbed = sources.filter((s) => {
    if (tab === "active")  return s.active;
    if (tab === "error")   return s.last_status === "error";
    if (tab === "review")  return s.last_status === "needs_review";
    if (tab === "default") return s.is_default;
    if (tab === "custom")  return !s.is_default;
    return true;
  });

  const errorCount  = sources.filter((s) => s.last_status === "error").length;
  const reviewCount = sources.filter((s) => s.last_status === "needs_review").length;
  const counts: Record<Tab, number> = {
    active:  sources.filter((s) => s.active).length,
    error:   errorCount,
    review:  reviewCount,
    default: sources.filter((s) => s.is_default).length,
    custom:  sources.filter((s) => !s.is_default).length,
    all:     sources.length,
  };

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete source "${name}" and all its signals?`)) return;
    setDeleting(id);
    try { await API.deleteSource(id); onRefresh(); } catch { /* ignore */ } finally { setDeleting(null); }
  }

  async function handleToggle(s: Source) {
    setToggling(s.id);
    try { await API.updateSource(s.id, { active: !s.active }); onRefresh(); } catch { /* ignore */ } finally { setToggling(null); }
  }

  async function handleResetDefaults() {
    setResetting(true); setMsg(null);
    try {
      const res = await API.resetDefaults();
      setMsg(res.message);
      onRefresh();
    } catch (err: unknown) { setMsg(`Error: ${(err as Error).message}`); }
    finally { setResetting(false); }
  }

  async function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null); setSaving(true);
    try {
      await API.createSource({ name: form.name.trim(), url: form.url.trim(), type: form.type, category: form.category.trim() || undefined, region: form.region.trim() || undefined, active: form.active });
      setForm({ name: "", url: "", type: "rss", category: "", region: "", active: true });
      setAddOpen(false);
      onRefresh();
    } catch (err: unknown) { setFormError((err as Error).message); }
    finally { setSaving(false); }
  }

  return (
    <div>
      {/* Controls row */}
      <div style={{ display: "flex", gap: 8, padding: "10px 16px", borderBottom: "1px solid #1e2535", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 0, border: "1px solid #1e2535", borderRadius: 2, overflow: "hidden" }}>
          {TABS.map((t, i) => {
            const isActive = tab === t.id;
            const accentColor = t.id === "error"  ? "#ef4444"
                              : t.id === "review" ? "#6366f1"
                              : "#3b82f6";
            return (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding: "4px 10px", fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
                cursor: "pointer", border: "none", fontFamily: "inherit",
                borderRight: i < TABS.length - 1 ? "1px solid #1e2535" : "none",
                background: isActive ? `${accentColor}26` : "#0f1117",
                color: isActive ? accentColor : counts[t.id] > 0 && (t.id === "error" || t.id === "review") ? accentColor : "#475569",
              }}>
                {t.label} ({counts[t.id]})
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" style={{ fontSize: 9, padding: "4px 10px" }} onClick={handleResetDefaults} disabled={resetting}>
            {resetting ? "RESTORING…" : "↺ RESET DEFAULTS"}
          </button>
          <button className="btn btn-primary" style={{ fontSize: 9, padding: "4px 10px" }} onClick={() => setAddOpen(!addOpen)}>
            {addOpen ? "✕ CANCEL" : "+ ADD SOURCE"}
          </button>
        </div>
      </div>

      {msg && (
        <div style={{ padding: "6px 16px", fontSize: 11, color: msg.startsWith("Error") ? "#ef4444" : "#22c55e", borderBottom: "1px solid #1e2535" }}>
          {msg}
        </div>
      )}

      {/* Add source form */}
      {addOpen && (
        <div style={{ padding: "14px 16px", borderBottom: "1px solid #1e2535", background: "#161b25" }}>
          <form onSubmit={handleAddSource}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
              <div><label>Source Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Reuters Top News" required /></div>
              <div style={{ gridColumn: "span 2" }}><label>Feed URL *</label><input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com/feed.rss" required /></div>
              <div><label>Type</label><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="rss">RSS</option><option value="json">JSON</option></select></div>
              <div><label>Category</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Technology" /></div>
              <div><label>Region</label><input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="Global" /></div>
            </div>
            {formError && <div style={{ marginTop: 10, padding: "6px 10px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 2, color: "#ef4444", fontSize: 11 }}>{formError}</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "ADDING…" : "ADD SOURCE"}</button>
              <button type="button" className="btn" onClick={() => setAddOpen(false)}>CANCEL</button>
            </div>
          </form>
        </div>
      )}

      {tabbed.length === 0 ? (
        <div style={{ padding: "24px 16px", color: "#475569", textAlign: "center", fontSize: 12 }}>
          {tab === "error"  ? "All monitored sources are healthy." :
           tab === "review" ? "No sources pending review. All library sources are validated." :
           tab === "active" ? "No active sources. Enable sources or click Reset Defaults." :
           "No sources found."}
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>Category</th>
                <th>Region</th>
                <th>Type</th>
                <th>Status</th>
                <th>Signals</th>
                <th>Last Error</th>
                <th>Active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tabbed.map((s) => (
                <tr key={s.id}>
                  <td style={{ minWidth: 180 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                      <StatusDot status={s.last_status} />
                      <span style={{ color: "#e2e8f0", fontWeight: 500, fontSize: 12 }}>{s.name}</span>
                      {s.is_default && <span style={{ fontSize: 8, padding: "1px 4px", background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)", color: "#93c5fd", borderRadius: 2 }}>DEFAULT</span>}
                    </div>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 9, color: "#334155", textDecoration: "none" }}>
                      {s.url.length > 50 ? s.url.slice(0, 50) + "…" : s.url}
                    </a>
                  </td>
                  <td style={{ fontSize: 11 }}>{s.category || <span style={{ color: "#334155" }}>—</span>}</td>
                  <td style={{ fontSize: 11 }}>{s.region || <span style={{ color: "#334155" }}>—</span>}</td>
                  <td><span style={{ fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "#475569" }}>{s.type}</span></td>
                  <td>
                    <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: statusColor(s.last_status) }}>
                      {statusLabel(s.last_status)}
                    </span>
                  </td>
                  <td style={{ textAlign: "right", color: "#94a3b8", fontSize: 12 }}>{s.signal_count ?? 0}</td>
                  <td style={{ fontSize: 11, color: s.last_status === "needs_review" ? "#6366f1" : "#ef4444", maxWidth: 200 }}>
                    {s.last_error
                      ? <span title={s.last_error} style={{ cursor: "help" }}>{friendlyError(s.last_error)}</span>
                      : <span style={{ color: "#334155" }}>—</span>}
                  </td>
                  <td>
                    <button className={`btn ${s.active ? "btn-green" : ""}`} style={{ padding: "3px 10px", fontSize: 10 }} onClick={() => handleToggle(s)} disabled={toggling === s.id}>
                      {s.active ? "ON" : "OFF"}
                    </button>
                  </td>
                  <td>
                    <button className="btn btn-danger" style={{ padding: "3px 10px", fontSize: 10 }} onClick={() => handleDelete(s.id, s.name)} disabled={deleting === s.id}>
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
