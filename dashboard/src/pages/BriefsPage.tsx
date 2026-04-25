import React, { useState, useEffect } from "react";
import BriefBuilder from "../components/BriefBuilder";
import { Stats, Source, Signal, API } from "../api";
import { DashboardFilters } from "../types";
import { getProtocol } from "../constants/protocols";

interface Props {
  stats: Stats | null;
  sources: Source[];
  filters: DashboardFilters;
}

export default function BriefsPage({ stats, sources, filters }: Props) {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const proto = getProtocol(filters.protocol);
    const params: Record<string, string> = { limit: "100", offset: "0" };
    if (filters.category) {
      params.category = filters.category;
    } else if (proto.categories.length > 0) {
      params.categories = proto.categories.join(",");
    }
    if (filters.severity) params.severity = filters.severity;
    API.getSignals(params)
      .then((page) => setSignals(page.data))
      .catch(() => setSignals([]))
      .finally(() => setLoading(false));
  }, [filters.protocol, filters.category, filters.severity]);

  const proto = getProtocol(filters.protocol);
  const filterLabel = filters.category
    ? filters.category
    : proto.id !== "all"
    ? proto.name
    : null;

  return (
    <div className="brief-print-root" style={{ padding: "20px 24px" }}>
      <div className="no-print" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 4 }}>
          Signal Brief
        </div>
        <div style={{ fontSize: 10, color: "#334155", lineHeight: 1.35 }}>
          Generate printable intelligence briefs from collected signals and source data.
          {filterLabel && <span style={{ marginLeft: 8, color: "#6366f1" }}>· {filterLabel}</span>}
        </div>
      </div>
      {loading ? (
        <div style={{ color: "#334155", fontSize: 12, padding: "24px 0" }}>Loading signals for brief…</div>
      ) : (
        <BriefBuilder
          stats={stats}
          signals={signals}
          sources={sources}
          open={true}
          onClose={() => {}}
          inline={true}
        />
      )}
    </div>
  );
}
