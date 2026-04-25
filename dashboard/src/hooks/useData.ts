import { useState, useEffect, useCallback, useRef } from "react";
import { API, Source, Stats, Run, StatsFilters } from "../api";

export function useHealth() {
  const [status, setStatus] = useState<"ok" | "error" | "checking">("checking");
  const check = useCallback(async () => {
    try {
      const res = await API.health();
      setStatus(res.db === "connected" ? "ok" : "error");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, [check]);

  return status;
}

export function useSources() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await API.getSources();
      setSources(data);
      setError(null);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, [refresh]);

  return { sources, loading, error, refresh };
}

export function useStats(filters?: StatsFilters) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const filtersKey = JSON.stringify(filters ?? {});
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const refresh = useCallback(async () => {
    try {
      const data = await API.getStats(filtersRef.current);
      setStats(data);
    } catch {
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [filtersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, [refresh]);

  return { stats, loading, refresh };
}

export function useRuns() {
  const [runs, setRuns] = useState<Run[]>([]);

  const refresh = useCallback(async () => {
    try {
      const data = await API.getRuns();
      setRuns(data);
    } catch {
      setRuns([]);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, [refresh]);

  return { runs, refresh };
}
