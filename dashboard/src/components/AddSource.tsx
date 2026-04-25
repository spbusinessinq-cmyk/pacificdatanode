import React, { useState } from "react";
import { API } from "../api";

interface Props {
  onAdded: () => void;
}

export default function AddSource({ onAdded }: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    url: "",
    type: "rss",
    category: "",
    region: "",
    active: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set(key: string, value: string | boolean) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await API.createSource({
        name: form.name.trim(),
        url: form.url.trim(),
        type: form.type,
        category: form.category.trim() || undefined,
        region: form.region.trim() || undefined,
        active: form.active,
      });
      setForm({ name: "", url: "", type: "rss", category: "", region: "", active: true });
      setOpen(false);
      onAdded();
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ margin: "0 24px 12px" }}>
      {!open ? (
        <button className="btn btn-primary" onClick={() => setOpen(true)}>
          + ADD SOURCE
        </button>
      ) : (
        <div className="panel" style={{ padding: 20 }}>
          <div className="panel-title" style={{ margin: "-20px -20px 16px", padding: "10px 16px" }}>
            Add Data Source
          </div>
          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label>Source Name *</label>
                <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Reuters Top News" required />
              </div>
              <div>
                <label>Feed URL *</label>
                <input value={form.url} onChange={(e) => set("url", e.target.value)} placeholder="https://example.com/feed.rss" required />
              </div>
              <div>
                <label>Type</label>
                <select value={form.type} onChange={(e) => set("type", e.target.value)}>
                  <option value="rss">RSS</option>
                  <option value="json">JSON</option>
                </select>
              </div>
              <div>
                <label>Category</label>
                <input value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="General News" />
              </div>
              <div>
                <label>Region</label>
                <input value={form.region} onChange={(e) => set("region", e.target.value)} placeholder="Global" />
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 0, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => set("active", e.target.checked)}
                    style={{ width: "auto" }}
                  />
                  <span style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#64748b" }}>
                    Active
                  </span>
                </label>
              </div>
            </div>

            {error && (
              <div style={{ marginTop: 12, padding: "8px 12px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 2, color: "#ef4444", fontSize: 11 }}>
                {error}
              </div>
            )}

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "ADDING…" : "ADD SOURCE"}
              </button>
              <button type="button" className="btn" onClick={() => setOpen(false)}>
                CANCEL
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
