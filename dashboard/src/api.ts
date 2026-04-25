const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface Source {
  id: string;
  name: string;
  url: string;
  type: string;
  category?: string;
  region?: string;
  active: boolean;
  is_default: boolean;
  last_checked?: string;
  last_status?: string;
  last_error?: string;
  signal_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Signal {
  id: string;
  source_id: string;
  source_name: string;
  title: string;
  url?: string;
  summary?: string;
  published_at?: string;
  fetched_at: string;
  category?: string;
  region?: string;
  hash: string;
  priority_score: number;
  tags?: string[];
  raw?: Record<string, unknown>;
}

export interface PriorityDistribution {
  critical: number;
  high: number;
  elevated: number;
  watch: number;
  low: number;
}

export interface Stats {
  totalSources: number;
  activeSources: number;
  totalSignals: number;
  signalsLast24h: number;
  signalsLast7d: number;
  signalsLast30d: number;
  sourcesHealthy: number;
  sourcesWarning: number;
  sourcesError: number;
  sourceStatusCounts: { last_status: string; n: number }[];
  categoryCounts: { category: string; n: number }[];
  regionCounts: { region: string; n: number }[];
  topTags: { tag: string; n: number }[];
  topSourcesBySignals: { name: string; n: number }[];
  timelineByDay: { day: string; n: number }[];
  timelineByHour: { hour: number; n: number }[];
  priorityDistribution: PriorityDistribution;
  latestRunSummary?: {
    id: string;
    started_at: string;
    finished_at?: string;
    status: string;
    items_found: number;
    items_inserted: number;
    items_duplicate: number;
    error?: string;
  };
  duplicatesSkippedLastRun: number;
  itemsInsertedLastRun: number;
  itemsFoundLastRun: number;
}

export interface CollectResult {
  ok: boolean;
  sourcesChecked: number;
  itemsFound: number;
  itemsInserted: number;
  duplicatesSkipped: number;
  maxTotalLimitHit: boolean;
  errors: { source: string; error?: string }[];
}

export interface Run {
  id: string;
  source_id: string;
  source_name?: string;
  started_at: string;
  finished_at?: string;
  status: string;
  items_found: number;
  items_inserted: number;
  items_duplicate: number;
  error?: string;
}

export interface SignalsPage {
  ok: boolean;
  data: Signal[];
  total: number;
  limit: number;
  offset: number;
}

export interface SignalFilters {
  q?: string;
  category?: string;
  categories?: string;
  region?: string;
  sourceId?: string;
  from?: string;
  to?: string;
  limit?: string;
  offset?: string;
  severity?: string;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data as T;
}

export interface StatsFilters {
  categories?: string;  // comma-separated list
  severity?: string;    // critical|high|elevated|watch|low
}

export const API = {
  health: () => api<{ ok: boolean; db: string; time: string }>("/health"),

  getSources: (params?: Record<string, string>) => {
    const q = params ? new URLSearchParams(params).toString() : "";
    return api<Source[]>(`/sources${q ? "?" + q : ""}`);
  },
  createSource: (body: Partial<Source>) =>
    api<Source>("/sources", { method: "POST", body: JSON.stringify(body) }),
  updateSource: (id: string, body: Partial<Source>) =>
    api<Source>(`/sources/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteSource: (id: string) =>
    api<{ ok: boolean }>(`/sources/${id}`, { method: "DELETE" }),
  resetDefaults: () =>
    api<{ ok: boolean; inserted: number; message: string }>("/sources/reset-defaults", { method: "POST" }),
  disableErrorSources: () =>
    api<{ ok: boolean; disabled: number }>("/sources/disable-errors", { method: "POST" }),
  retryErrorSources: () =>
    api<{ ok: boolean; reset: number }>("/sources/retry-errors", { method: "POST" }),

  getSignals: (filters: SignalFilters) => {
    const params: Record<string, string> = {};
    if (filters.q) params.q = filters.q;
    if (filters.category) params.category = filters.category;
    if (filters.categories) params.categories = filters.categories;
    if (filters.region) params.region = filters.region;
    if (filters.sourceId) params.sourceId = filters.sourceId;
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;
    if (filters.limit) params.limit = filters.limit;
    if (filters.offset) params.offset = filters.offset;
    if (filters.severity) params.severity = filters.severity;
    const q = new URLSearchParams(params).toString();
    return api<SignalsPage>(`/signals${q ? "?" + q : ""}`);
  },

  getStats: (filters?: StatsFilters) => {
    const p: Record<string, string> = {};
    if (filters?.categories) p.categories = filters.categories;
    if (filters?.severity)   p.severity   = filters.severity;
    const q = new URLSearchParams(p).toString();
    return api<Stats>(`/stats${q ? "?" + q : ""}`);
  },

  collectNow: (sourceId?: string) =>
    api<CollectResult>("/collect-now", {
      method: "POST",
      body: JSON.stringify(sourceId ? { sourceId } : {}),
    }),

  getRuns: () => api<Run[]>("/runs"),

  clearSignals: () =>
    api<{ ok: boolean; deleted: number }>("/signals/clear", { method: "DELETE" }),
};
