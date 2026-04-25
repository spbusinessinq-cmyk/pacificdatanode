import express from "express";
import cors from "cors";
import { checkDbConnection } from "./db";
import pool from "./db";
import { collectAllSources } from "./collect";

const app = express();
const PORT = parseInt(process.env.API_PORT || "8088", 10);

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ─── Health ───────────────────────────────────────────────────────────────────
app.get("/health", async (_req, res) => {
  const dbOk = await checkDbConnection();
  res.json({
    ok: true,
    service: "Pacific Data Node API",
    db: dbOk ? "connected" : "error",
    time: new Date().toISOString(),
  });
});

// ─── Default source list (mirrors init.sql seed) ──────────────────────────────
// active=true  → validated working feed, collected by default
// active=false → dead/blocked URL kept in library for operator review
const DEFAULT_SOURCES: Array<{ name: string; url: string; type: string; category: string; region: string; active: boolean; lastStatus?: string; lastError?: string }> = [
  // ── Validated active sources ──────────────────────────────────────────────
  { name: "NPR Top News",          url: "https://feeds.npr.org/1001/rss.xml",                                                                  type: "rss", category: "General News",  region: "US",     active: true },
  { name: "NPR Politics",          url: "https://feeds.npr.org/1014/rss.xml",                                                                  type: "rss", category: "Policy",        region: "US",     active: true },
  { name: "NPR Science",           url: "https://feeds.npr.org/1007/rss.xml",                                                                  type: "rss", category: "Science",       region: "US",     active: true },
  { name: "BBC World News",        url: "https://feeds.bbci.co.uk/news/world/rss.xml",                                                         type: "rss", category: "World",         region: "Global", active: true },
  { name: "White House",           url: "https://www.whitehouse.gov/briefings-statements/feed/",                                               type: "rss", category: "Government",    region: "US",     active: true },
  { name: "Federal Register",      url: "https://www.federalregister.gov/api/v1/articles.rss?",                                               type: "rss", category: "Government",    region: "US",     active: true },
  { name: "GovInfo Daily Comp.",   url: "https://www.govinfo.gov/rss/dcpd.xml",                                                               type: "rss", category: "Government",    region: "US",     active: true },
  { name: "GovInfo Cong. Record",  url: "https://www.govinfo.gov/rss/crecb.xml",                                                              type: "rss", category: "Policy",        region: "US",     active: true },
  { name: "DOJ News",              url: "https://www.justice.gov/news/rss",                                                                    type: "rss", category: "Government",    region: "US",     active: true },
  { name: "GAO Reports",           url: "https://www.gao.gov/rss/reports.xml",                                                                type: "rss", category: "Government",    region: "US",     active: true },
  { name: "DOD News",              url: "https://www.defense.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945&max=10",            type: "rss", category: "Defense",       region: "US",     active: true },
  { name: "NASA Breaking News",    url: "https://www.nasa.gov/rss/dyn/breaking_news.rss",                                                     type: "rss", category: "Science",       region: "US",     active: true },
  { name: "NIST News",             url: "https://www.nist.gov/news-events/news/rss.xml",                                                      type: "rss", category: "Technology",    region: "US",     active: true },
  { name: "NSF News",              url: "https://www.nsf.gov/rss/rss_www_news.xml",                                                           type: "rss", category: "Science",       region: "US",     active: true },
  { name: "CDC Updates",           url: "https://tools.cdc.gov/api/v2/resources/media/403372.rss",                                            type: "rss", category: "Science",       region: "US",     active: true },
  { name: "MIT News",              url: "https://news.mit.edu/rss/feed",                                                                       type: "rss", category: "Science",       region: "Global", active: true },
  { name: "Science Daily",         url: "https://www.sciencedaily.com/rss/all.xml",                                                           type: "rss", category: "Science",       region: "Global", active: true },
  { name: "Ars Technica",          url: "https://feeds.arstechnica.com/arstechnica/index/",                                                   type: "rss", category: "Technology",    region: "Global", active: true },
  { name: "Hacker News",           url: "https://hnrss.org/frontpage",                                                                        type: "rss", category: "Technology",    region: "Global", active: true },
  { name: "CISA Alerts",           url: "https://www.cisa.gov/uscert/ncas/alerts.xml",                                                        type: "rss", category: "Cybersecurity", region: "US",     active: true },
  { name: "CISA News",             url: "https://www.cisa.gov/news.xml",                                                                      type: "rss", category: "Cybersecurity", region: "US",     active: true },
  { name: "Krebs on Security",     url: "https://krebsonsecurity.com/feed/",                                                                  type: "rss", category: "Cybersecurity", region: "Global", active: true },
  { name: "Schneier on Security",  url: "https://www.schneier.com/feed/",                                                                     type: "rss", category: "Cybersecurity", region: "Global", active: true },
  { name: "Federal Reserve",       url: "https://www.federalreserve.gov/feeds/press_all.xml",                                                 type: "rss", category: "Economy",       region: "US",     active: true },
  { name: "BLS News Release",      url: "https://www.bls.gov/feed/bls_latest.rss",                                                           type: "rss", category: "Economy",       region: "US",     active: true },
  { name: "SEC EDGAR Current",     url: "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=&dateb=&owner=include&count=40&output=atom", type: "rss", category: "Economy", region: "US", active: true },
  { name: "USGS Earthquakes M4.5+",url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.atom",                           type: "rss", category: "Infrastructure", region: "Global", active: true },

  // ── Inactive library sources (dead URLs — kept for operator review) ─────────
  { name: "State Department",      url: "https://www.state.gov/feed/",                                              type: "rss", category: "Government",    region: "US",     active: false, lastStatus: "needs_review", lastError: "Feed returned HTML — no RSS items found. Verify current feed URL." },
  { name: "DHS News",              url: "https://www.dhs.gov/sites/default/files/feeds/news.xml",                  type: "rss", category: "Government",    region: "US",     active: false, lastStatus: "needs_review", lastError: "HTTP 404 — feed URL no longer active." },
  { name: "FTC Press Releases",    url: "https://www.ftc.gov/feeds/press-release-rss.xml",                         type: "rss", category: "Government",    region: "US",     active: false, lastStatus: "needs_review", lastError: "HTTP 404 — feed URL no longer active." },
  { name: "FEMA News",             url: "https://www.fema.gov/feeds/news.xml",                                     type: "rss", category: "Government",    region: "US",     active: false, lastStatus: "needs_review", lastError: "HTTP 404 — feed URL no longer active." },
  { name: "CISA Advisories",       url: "https://www.cisa.gov/uscert/ncas/advisories.xml",                         type: "rss", category: "Cybersecurity", region: "US",     active: false, lastStatus: "needs_review", lastError: "HTTP 404 — replaced by CISA News (cisa.gov/news.xml)." },
  { name: "US Treasury",           url: "https://home.treasury.gov/system/files/treasury-news-feed.xml",           type: "rss", category: "Economy",       region: "US",     active: false, lastStatus: "needs_review", lastError: "HTTP 404 — feed URL no longer active." },
  { name: "EIA Energy News",       url: "https://www.eia.gov/rss/news.xml",                                        type: "rss", category: "Energy",        region: "US",     active: false, lastStatus: "needs_review", lastError: "HTTP 404 — feed URL no longer active." },
  { name: "NOAA News",             url: "https://www.noaa.gov/media-release/feed",                                 type: "rss", category: "Infrastructure", region: "US",    active: false, lastStatus: "needs_review", lastError: "HTTP 403 — access forbidden." },
  { name: "EPA News Releases",     url: "https://www.epa.gov/newsreleases/search/rss",                             type: "rss", category: "Government",    region: "US",     active: false, lastStatus: "needs_review", lastError: "HTTP 202 — feed pending/async, no items returned." },
];

// ─── Sources ──────────────────────────────────────────────────────────────────
app.get("/sources", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, COUNT(sig.id)::int AS signal_count
       FROM sources s
       LEFT JOIN signals sig ON sig.source_id = s.id
       GROUP BY s.id
       ORDER BY s.created_at ASC`
    );
    res.json(rows);
  } catch (err: unknown) {
    console.error("[GET /sources]", (err as Error).message);
    res.status(500).json({ ok: false, error: "Failed to fetch sources" });
  }
});

app.post("/sources", async (req, res) => {
  const { name, url, type = "rss", category, region, active = true } = req.body;
  if (!name || !url) {
    return res.status(400).json({ ok: false, error: "name and url are required" });
  }
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return res.status(400).json({ ok: false, error: "URL must use http or https" });
    }
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid URL" });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO sources (name, url, type, category, region, active, is_default)
       VALUES ($1,$2,$3,$4,$5,$6,FALSE) RETURNING *`,
      [name.trim(), url.trim(), type, category || null, region || null, active]
    );
    return res.status(201).json(rows[0]);
  } catch (err: unknown) {
    const message = (err as Error).message;
    if (message.includes("unique")) {
      return res.status(409).json({ ok: false, error: "Source URL already exists" });
    }
    console.error("[POST /sources]", message);
    return res.status(500).json({ ok: false, error: "Failed to create source" });
  }
});

app.patch("/sources/:id", async (req, res) => {
  const { id } = req.params;
  const fields = req.body as Record<string, unknown>;
  const allowed = ["name", "url", "type", "category", "region", "active", "last_status", "last_error"];
  const updates: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const key of allowed) {
    if (key in fields) {
      updates.push(`${key} = $${i++}`);
      values.push(fields[key]);
    }
  }
  if (updates.length === 0) {
    return res.status(400).json({ ok: false, error: "No valid fields to update" });
  }
  updates.push(`updated_at = NOW()`);
  values.push(id);

  try {
    const { rows } = await pool.query(
      `UPDATE sources SET ${updates.join(", ")} WHERE id = $${i} RETURNING *`,
      values
    );
    if (rows.length === 0) return res.status(404).json({ ok: false, error: "Source not found" });
    return res.json(rows[0]);
  } catch (err: unknown) {
    console.error("[PATCH /sources/:id]", (err as Error).message);
    return res.status(500).json({ ok: false, error: "Failed to update source" });
  }
});

app.delete("/sources/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query(`DELETE FROM sources WHERE id = $1`, [id]);
    if (!rowCount) return res.status(404).json({ ok: false, error: "Source not found" });
    return res.json({ ok: true });
  } catch (err: unknown) {
    console.error("[DELETE /sources/:id]", (err as Error).message);
    return res.status(500).json({ ok: false, error: "Failed to delete source" });
  }
});

// ─── Reset Default Sources ────────────────────────────────────────────────────
app.post("/sources/reset-defaults", async (_req, res) => {
  try {
    let inserted = 0;
    for (const s of DEFAULT_SOURCES) {
      // Restore missing sources; for library-only (inactive) sources, seed with
      // needs_review status and error note so the UI shows them correctly.
      const result = await pool.query(
        `INSERT INTO sources (name, url, type, category, region, active, is_default, last_status, last_error)
         VALUES ($1,$2,$3,$4,$5,$6,TRUE,$7,$8)
         ON CONFLICT (url) DO UPDATE SET
           is_default  = TRUE,
           active      = EXCLUDED.active,
           last_status = CASE WHEN EXCLUDED.active = FALSE THEN EXCLUDED.last_status ELSE sources.last_status END,
           last_error  = CASE WHEN EXCLUDED.active = FALSE THEN EXCLUDED.last_error  ELSE sources.last_error  END,
           updated_at  = NOW()
         RETURNING (xmax = 0) AS was_inserted`,
        [s.name, s.url, s.type, s.category, s.region, s.active, s.lastStatus ?? null, s.lastError ?? null]
      );
      if (result.rows[0]?.was_inserted) inserted++;
    }
    return res.json({ ok: true, inserted, message: `${inserted} missing default sources restored.` });
  } catch (err: unknown) {
    console.error("[POST /sources/reset-defaults]", (err as Error).message);
    return res.status(500).json({ ok: false, error: "Failed to reset default sources" });
  }
});

// ─── Disable Error Sources ────────────────────────────────────────────────────
app.post("/sources/disable-errors", async (_req, res) => {
  try {
    const { rowCount } = await pool.query(
      `UPDATE sources SET active = FALSE, updated_at = NOW() WHERE last_status = 'error' AND active = TRUE`
    );
    return res.json({ ok: true, disabled: rowCount ?? 0 });
  } catch (err: unknown) {
    console.error("[POST /sources/disable-errors]", (err as Error).message);
    return res.status(500).json({ ok: false, error: "Failed to disable error sources" });
  }
});

// ─── Retry Error Sources ──────────────────────────────────────────────────────
app.post("/sources/retry-errors", async (_req, res) => {
  try {
    const { rowCount } = await pool.query(
      `UPDATE sources SET active = TRUE, last_status = NULL, last_error = NULL, updated_at = NOW()
       WHERE last_status = 'error'`
    );
    return res.json({ ok: true, reset: rowCount ?? 0 });
  } catch (err: unknown) {
    console.error("[POST /sources/retry-errors]", (err as Error).message);
    return res.status(500).json({ ok: false, error: "Failed to retry error sources" });
  }
});

// ─── Signals ──────────────────────────────────────────────────────────────────
app.get("/signals", async (req, res) => {
  const {
    limit = "25",
    offset = "0",
    category,
    categories,
    region,
    sourceId,
    q,
    from,
    to,
    severity,
  } = req.query as Record<string, string>;

  const limitN = Math.min(parseInt(limit, 10) || 25, 500);
  const offsetN = Math.max(parseInt(offset, 10) || 0, 0);

  const conditions: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  // Multi-category filter (comma-separated list)
  if (categories && categories.trim()) {
    const cats = categories.split(",").map((c) => c.trim()).filter(Boolean);
    if (cats.length > 0) {
      conditions.push(`sig.category = ANY($${idx++})`);
      params.push(cats);
    }
  } else if (category) {
    conditions.push(`sig.category ILIKE $${idx++}`);
    params.push(`%${category}%`);
  }

  if (region)   { conditions.push(`sig.region ILIKE $${idx++}`); params.push(`%${region}%`); }
  if (sourceId) { conditions.push(`sig.source_id = $${idx++}`); params.push(sourceId); }
  if (q)        {
    conditions.push(`(sig.title ILIKE $${idx} OR sig.summary ILIKE $${idx})`);
    params.push(`%${q}%`);
    idx++;
  }
  if (from)     { conditions.push(`sig.published_at >= $${idx++}`); params.push(new Date(from)); }
  if (to)       { conditions.push(`sig.published_at <= $${idx++}`); params.push(new Date(to)); }

  // Severity filter maps to priority_score bands
  if (severity) {
    const sevMap: Record<string, string> = {
      critical: `sig.priority_score >= 70`,
      high:     `sig.priority_score >= 50`,
      elevated: `sig.priority_score >= 20`,
      watch:    `sig.priority_score > 0`,
      low:      `sig.priority_score = 0`,
    };
    if (sevMap[severity]) conditions.push(sevMap[severity]);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const [dataRes, countRes] = await Promise.all([
      pool.query(
        `SELECT sig.*, s.name AS source_name
         FROM signals sig
         JOIN sources s ON s.id = sig.source_id
         ${where}
         ORDER BY sig.published_at DESC NULLS LAST, sig.fetched_at DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, limitN, offsetN]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS total
         FROM signals sig
         JOIN sources s ON s.id = sig.source_id
         ${where}`,
        params
      ),
    ]);

    res.json({
      ok: true,
      data: dataRes.rows,
      total: countRes.rows[0].total,
      limit: limitN,
      offset: offsetN,
    });
  } catch (err: unknown) {
    console.error("[GET /signals]", (err as Error).message);
    res.status(500).json({ ok: false, error: "Failed to fetch signals" });
  }
});

// ─── Clear All Signals ────────────────────────────────────────────────────────
app.delete("/signals/clear", async (_req, res) => {
  try {
    const { rowCount } = await pool.query(`DELETE FROM signals`);
    return res.json({ ok: true, deleted: rowCount ?? 0 });
  } catch (err: unknown) {
    console.error("[DELETE /signals/clear]", (err as Error).message);
    return res.status(500).json({ ok: false, error: "Failed to clear signals" });
  }
});

// ─── Stats ────────────────────────────────────────────────────────────────────
// Helper: build a WHERE fragment + param array for signal-side filters.
// Time conditions are always inlined (no extra params needed).
function buildSigFilter(catParam: string, severity: string, alias = "") {
  const pf = alias ? `${alias}.` : "";
  const conds: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  const cats = catParam ? catParam.split(",").map((s) => s.trim()).filter(Boolean) : [];
  if (cats.length > 0) {
    conds.push(`${pf}category = ANY($${idx++})`);
    params.push(cats);
  }
  if (severity) {
    const sevMap: Record<string, string> = {
      critical: `${pf}priority_score >= 70`,
      high:     `${pf}priority_score >= 50`,
      elevated: `${pf}priority_score >= 20`,
      watch:    `${pf}priority_score > 0`,
      low:      `${pf}priority_score = 0`,
    };
    if (sevMap[severity]) conds.push(sevMap[severity]);
  }
  const where = conds.length > 0 ? `WHERE ${conds.join(" AND ")}` : "";
  const and   = conds.length > 0 ? ` AND ` : "";
  return { where, and, params };
}

app.get("/stats", async (req, res) => {
  const { categories: catParam = "", severity = "" } = req.query as Record<string, string>;
  const sf    = buildSigFilter(catParam, severity);           // bare table queries
  const sfSig = buildSigFilter(catParam, severity, "sig");    // JOIN-aliased queries
  const p = sf.params;

  // Inline time-extension helpers
  const w    = sf.where;
  const and  = sf.and;
  const w24  = `${w ? w + and : "WHERE "}fetched_at >= NOW() - INTERVAL '24 hours'`;
  const w7d  = `${w ? w + and : "WHERE "}fetched_at >= NOW() - INTERVAL '7 days'`;
  const w30d = `${w ? w + and : "WHERE "}fetched_at >= NOW() - INTERVAL '30 days'`;

  const wSig = sfSig.where;

  try {
    const [
      totalSources,
      activeSources,
      totalSignals,
      signals24h,
      signals7d,
      signals30d,
      sourceStatus,
      categoryCounts,
      regionCounts,
      topTags,
      topSourcesBySignals,
      timelineDay,
      timelineHour,
      latestRun,
      priorityDist,
    ] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS n FROM sources`),
      pool.query(`SELECT COUNT(*)::int AS n FROM sources WHERE active = TRUE`),
      pool.query(`SELECT COUNT(*)::int AS n FROM signals ${w}`, p),
      pool.query(`SELECT COUNT(*)::int AS n FROM signals ${w24}`, p),
      pool.query(`SELECT COUNT(*)::int AS n FROM signals ${w7d}`, p),
      pool.query(`SELECT COUNT(*)::int AS n FROM signals ${w30d}`, p),
      pool.query(`SELECT last_status, COUNT(*)::int AS n FROM sources WHERE active = TRUE GROUP BY last_status`),
      pool.query(`SELECT category, COUNT(*)::int AS n FROM signals ${w ? w + and : "WHERE "}category IS NOT NULL GROUP BY category ORDER BY n DESC LIMIT 12`, p),
      pool.query(`SELECT region, COUNT(*)::int AS n FROM signals ${w ? w + and : "WHERE "}region IS NOT NULL GROUP BY region ORDER BY n DESC LIMIT 10`, p),
      pool.query(`SELECT unnest(tags) AS tag, COUNT(*)::int AS n FROM signals ${w} GROUP BY tag ORDER BY n DESC LIMIT 20`, p),
      pool.query(`SELECT s.name, COUNT(sig.id)::int AS n FROM signals sig JOIN sources s ON s.id = sig.source_id ${wSig} GROUP BY s.name ORDER BY n DESC LIMIT 10`, p),
      pool.query(`SELECT DATE(fetched_at) AS day, COUNT(*)::int AS n FROM signals ${w30d} GROUP BY day ORDER BY day`, p),
      pool.query(`SELECT DATE_PART('hour', fetched_at)::int AS hour, COUNT(*)::int AS n FROM signals ${w7d} GROUP BY hour ORDER BY hour`, p),
      pool.query(`SELECT *, (SELECT COALESCE(SUM(items_duplicate),0)::int FROM collection_runs WHERE started_at >= NOW() - INTERVAL '1 hour') AS duplicates_last_run,
                         (SELECT COALESCE(SUM(items_inserted),0)::int  FROM collection_runs WHERE started_at >= NOW() - INTERVAL '1 hour') AS inserted_last_run,
                         (SELECT COALESCE(SUM(items_found),0)::int     FROM collection_runs WHERE started_at >= NOW() - INTERVAL '1 hour') AS found_last_run
                  FROM collection_runs ORDER BY started_at DESC LIMIT 1`),
      pool.query(`
        SELECT
          COUNT(CASE WHEN priority_score >= 70 THEN 1 END)::int AS critical,
          COUNT(CASE WHEN priority_score >= 50 AND priority_score < 70 THEN 1 END)::int AS high,
          COUNT(CASE WHEN priority_score >= 20 AND priority_score < 50 THEN 1 END)::int AS elevated,
          COUNT(CASE WHEN priority_score > 0  AND priority_score < 20 THEN 1 END)::int AS watch,
          COUNT(CASE WHEN priority_score = 0 THEN 1 END)::int AS low
        FROM signals ${w24}
      `, p),
    ]);

    const statusMap = Object.fromEntries(sourceStatus.rows.map((r: { last_status: string; n: number }) => [r.last_status, r.n]));
    const run = latestRun.rows[0] || null;
    const pd = priorityDist.rows[0] || { critical: 0, high: 0, elevated: 0, watch: 0, low: 0 };

    res.json({
      totalSources:      totalSources.rows[0].n,
      activeSources:     activeSources.rows[0].n,
      totalSignals:      totalSignals.rows[0].n,
      signalsLast24h:    signals24h.rows[0].n,
      signalsLast7d:     signals7d.rows[0].n,
      signalsLast30d:    signals30d.rows[0].n,
      sourcesHealthy:    statusMap["healthy"] ?? 0,
      sourcesWarning:    statusMap["warning"] ?? 0,
      sourcesError:      statusMap["error"]   ?? 0,
      sourceStatusCounts:    sourceStatus.rows,
      categoryCounts:        categoryCounts.rows,
      regionCounts:          regionCounts.rows,
      topTags:               topTags.rows,
      topSourcesBySignals:   topSourcesBySignals.rows,
      timelineByDay:         timelineDay.rows,
      timelineByHour:        timelineHour.rows,
      priorityDistribution: {
        critical: pd.critical,
        high:     pd.high,
        elevated: pd.elevated,
        watch:    pd.watch,
        low:      pd.low,
      },
      latestRunSummary: run
        ? {
            id: run.id,
            started_at: run.started_at,
            finished_at: run.finished_at,
            status: run.status,
            items_found: run.items_found,
            items_inserted: run.items_inserted,
            items_duplicate: run.items_duplicate ?? 0,
            error: run.error,
          }
        : null,
      duplicatesSkippedLastRun: run?.duplicates_last_run ?? 0,
      itemsInsertedLastRun:     run?.inserted_last_run ?? 0,
      itemsFoundLastRun:        run?.found_last_run ?? 0,
    });
  } catch (err: unknown) {
    console.error("[GET /stats]", (err as Error).message);
    res.status(500).json({ ok: false, error: "Failed to fetch stats" });
  }
});

// ─── Collect Now ──────────────────────────────────────────────────────────────
app.post("/collect-now", async (req, res) => {
  const { sourceId } = req.body as { sourceId?: string };
  try {
    const { results, maxTotalLimitHit } = await collectAllSources(sourceId);
    const sourcesChecked = results.length;
    const itemsFound = results.reduce((s, r) => s + r.found, 0);
    const itemsInserted = results.reduce((s, r) => s + r.inserted, 0);
    const duplicatesSkipped = results.reduce((s, r) => s + r.duplicates, 0);
    const errors = results.filter((r) => r.error).map((r) => ({ source: r.sourceName, error: r.error }));
    res.json({ ok: true, sourcesChecked, itemsFound, itemsInserted, duplicatesSkipped, maxTotalLimitHit, errors });
  } catch (err: unknown) {
    console.error("[POST /collect-now]", (err as Error).message);
    res.status(500).json({ ok: false, error: "Collection failed" });
  }
});

// ─── Runs ─────────────────────────────────────────────────────────────────────
app.get("/runs", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.*, s.name AS source_name
       FROM collection_runs r
       LEFT JOIN sources s ON s.id = r.source_id
       ORDER BY r.started_at DESC
       LIMIT 100`
    );
    res.json(rows);
  } catch (err: unknown) {
    console.error("[GET /runs]", (err as Error).message);
    res.status(500).json({ ok: false, error: "Failed to fetch runs" });
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[API] Pacific Data Node API listening on port ${PORT}`);
  checkDbConnection().then((ok) => {
    console.log(`[API] Database: ${ok ? "connected" : "ERROR - check DATABASE_URL"}`);
  });
});
