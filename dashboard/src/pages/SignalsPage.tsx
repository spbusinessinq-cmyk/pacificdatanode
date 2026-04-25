import React, { useState, useCallback, useEffect, useRef } from "react";
import SignalList from "../components/SignalList";
import { Source, SignalsPage as SignalsPageData, API } from "../api";
import { getProtocol } from "../constants/protocols";
import { DashboardFilters } from "../types";

function lsGet<T>(key: string, def: T): T {
  try { return (JSON.parse(localStorage.getItem(key) || "null") as T) ?? def; }
  catch { return def; }
}
function lsSet(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ }
}

interface Props {
  sources: Source[];
  filters: DashboardFilters;
  onFilterChange: (key: keyof DashboardFilters, value: string) => void;
}

export default function SignalsPage({ sources, filters, onFilterChange }: Props) {
  const [pageSize, setPageSize] = useState<number>(() => lsGet("pageSize", 25));
  const [searchQ, setSearchQ] = useState("");
  const [signalsPage, setSignalsPage] = useState<SignalsPageData | null>(null);
  const [signalsLoading, setSignalsLoading] = useState(false);

  const accumulatedRef = useRef<SignalsPageData | null>(null);
  accumulatedRef.current = signalsPage;

  useEffect(() => { lsSet("pageSize", pageSize); }, [pageSize]);

  const fetchSignals = useCallback(async (reset: boolean) => {
    setSignalsLoading(true);
    try {
      const proto = getProtocol(filters.protocol);
      const params: Record<string, string> = { limit: String(pageSize) };
      if (!reset && accumulatedRef.current) {
        params.offset = String(accumulatedRef.current.data.length);
      } else {
        params.offset = "0";
      }
      if (searchQ)            params.q        = searchQ;
      if (filters.region)     params.region   = filters.region;
      if (filters.severity)   params.severity = filters.severity;

      if (filters.category) {
        params.category = filters.category;
      } else if (proto.categories.length > 0) {
        params.categories = proto.categories.join(",");
      }

      const result = await API.getSignals(params);
      setSignalsPage((prev) => {
        if (reset || !prev) return result;
        return { ...result, data: [...prev.data, ...result.data] };
      });
    } catch (err) {
      console.error("Failed to fetch signals:", err);
    } finally {
      setSignalsLoading(false);
    }
  }, [filters.protocol, filters.category, filters.region, filters.severity, pageSize, searchQ]);

  useEffect(() => {
    fetchSignals(true);
  }, [fetchSignals]);

  const protocol = getProtocol(filters.protocol);

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#475569", marginBottom: 4 }}>
              Signals
            </div>
            <div style={{ fontSize: 10, color: "#334155", lineHeight: 1.35 }}>
              Browse, search, and filter collected intelligence signals.
            </div>
          </div>
          {(filters.category || filters.region || filters.severity) && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {filters.category && (
                <button className="btn" style={{ fontSize: 9, padding: "3px 8px", color: "#6366f1", borderColor: "rgba(99,102,241,0.3)" }} onClick={() => onFilterChange("category", "")}>
                  ✕ {filters.category}
                </button>
              )}
              {filters.region && (
                <button className="btn" style={{ fontSize: 9, padding: "3px 8px" }} onClick={() => onFilterChange("region", "")}>
                  ✕ {filters.region}
                </button>
              )}
              {filters.severity && (
                <button className="btn btn-danger" style={{ fontSize: 9, padding: "3px 8px" }} onClick={() => onFilterChange("severity", "")}>
                  ✕ {filters.severity}
                </button>
              )}
              <button className="btn" style={{ fontSize: 9, padding: "3px 8px", color: "#475569" }} onClick={() => {
                onFilterChange("category", "");
                onFilterChange("region", "");
                onFilterChange("severity", "");
              }}>
                Clear All
              </button>
            </div>
          )}
        </div>
      </div>
      <SignalList
        page={signalsPage}
        sources={sources}
        loading={signalsLoading}
        protocol={protocol}
        onLoadMore={() => fetchSignals(false)}
        onSearch={(q) => setSearchQ(q)}
        onCategoryFilter={(cat) => onFilterChange("category", cat)}
        onRegionFilter={(reg) => onFilterChange("region", reg)}
        onSeverityFilter={(sev) => onFilterChange("severity", sev)}
        onPageSizeChange={(n) => setPageSize(n)}
        pageSize={pageSize}
        searchQ={searchQ}
        categoryFilter={filters.category}
        regionFilter={filters.region}
        severityFilter={filters.severity}
      />
    </div>
  );
}
