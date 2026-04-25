import React from "react";
import Visualizations from "../components/Visualizations";
import { Stats, Source } from "../api";
import { DashboardFilters } from "../types";
import { PROTOCOLS } from "../constants/protocols";

interface Props {
  stats: Stats | null;
  sources: Source[];
  filters: DashboardFilters;
  onFilterChange: (key: keyof DashboardFilters, value: string) => void;
}

export default function VisualsPage({ stats, sources, filters, onFilterChange }: Props) {
  const proto = PROTOCOLS.find((p) => p.id === filters.protocol);
  const filterLabel = filters.category
    ? filters.category
    : proto && proto.id !== "all"
    ? proto.name
    : null;

  return (
    <div>
      <div style={{ padding: "18px 24px 8px", borderBottom: "1px solid #1a2030", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 4 }}>
            Visuals
          </div>
          <div style={{ fontSize: 10, color: "#334155", lineHeight: 1.35 }}>
            Charts and analytics across signal velocity, categories, sources, and priority distribution.
            {filterLabel && <span style={{ marginLeft: 8, color: "#6366f1" }}>· {filterLabel}</span>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {filters.severity && (
            <button className="btn btn-danger" style={{ fontSize: 9, padding: "3px 8px" }} onClick={() => onFilterChange("severity", "")}>
              ✕ {filters.severity}
            </button>
          )}
          {filters.category && (
            <button className="btn" style={{ fontSize: 9, padding: "3px 8px", color: "#6366f1", borderColor: "rgba(99,102,241,0.3)" }} onClick={() => onFilterChange("category", "")}>
              ✕ {filters.category}
            </button>
          )}
        </div>
      </div>
      {stats ? (
        <Visualizations stats={stats} sources={sources} filters={filters} onFilterChange={onFilterChange} />
      ) : (
        <div style={{ color: "#334155", fontSize: 12, padding: "24px" }}>Loading stats…</div>
      )}
    </div>
  );
}
