import { Pool } from "pg";
import { createHash } from "crypto";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const RssParser = require("rss-parser") as new (opts?: object) => {
  parseURL(url: string): Promise<{ items: Array<{ title?: string; link?: string; pubDate?: string; contentSnippet?: string; content?: string; summary?: string }> }>;
};

const INTERVAL_SECONDS = parseInt(process.env.COLLECT_INTERVAL_SECONDS || "300", 10);
const MAX_ITEMS_PER_SOURCE = parseInt(process.env.MAX_ITEMS_PER_SOURCE || "100", 10);
const MAX_TOTAL_ITEMS_PER_RUN = parseInt(process.env.MAX_TOTAL_ITEMS_PER_RUN || "1500", 10);
const USER_AGENT = "PacificDataNode/1.0";
const FETCH_TIMEOUT_MS = 15000;

const PRIORITY_KEYWORDS = [
  "emergency", "alert", "warning", "attack", "cyber", "outage",
  "fire", "earthquake", "evacuation", "indictment", "lawsuit",
  "executive order", "surveillance", "protest", "strike",
  "sanctions", "military",
];

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});

pool.on("error", (err) => {
  console.error("[DB] Pool error:", err.message);
});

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
  if (raw.length > 120) return raw.slice(0, 120) + "…";
  return raw;
}

function scorePriority(text: string): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const kw of PRIORITY_KEYWORDS) {
    if (lower.includes(kw)) score += 10;
  }
  return Math.min(score, 100);
}

function extractTags(text: string, category?: string | null): string[] {
  const tags: string[] = [];
  const lower = text.toLowerCase();
  for (const kw of PRIORITY_KEYWORDS) {
    if (lower.includes(kw)) tags.push(kw.replace(/ /g, "-"));
  }
  if (category) tags.push(category.toLowerCase().replace(/ /g, "-"));
  return [...new Set(tags)];
}

function makeHash(sourceId: string, title: string, url?: string | null, publishedAt?: Date | null): string {
  const normUrl = url ? url.trim().replace(/\/+$/, "").toLowerCase() : null;
  const normTitle = title.toLowerCase().trim();
  const normDate =
    publishedAt instanceof Date && !isNaN(publishedAt.getTime())
      ? publishedAt.toISOString()
      : "";
  if (normUrl) {
    return createHash("sha256").update(`${sourceId}|url|${normUrl}`).digest("hex");
  }
  return createHash("sha256").update(`${sourceId}|title|${normTitle}|${normDate}`).digest("hex");
}

async function collectRss(
  sourceId: string,
  url: string,
  category?: string | null,
  region?: string | null,
  maxItems = MAX_ITEMS_PER_SOURCE
): Promise<{ found: number; inserted: number; duplicates: number }> {
  const parser = new RssParser({
    headers: { "User-Agent": USER_AGENT },
    timeout: FETCH_TIMEOUT_MS,
  });

  const feed = await parser.parseURL(url);
  const items = feed.items.slice(0, maxItems);
  let inserted = 0;
  let duplicates = 0;
  const found = items.length;

  for (const item of items) {
    const title = item.title?.trim() || "Untitled Signal";
    const itemUrl = item.link?.trim() || null;
    const summary = (item.contentSnippet || item.content || item.summary || "").trim() || null;
    const publishedAt = item.pubDate ? new Date(item.pubDate) : null;
    const hash = makeHash(sourceId, title, itemUrl, publishedAt);
    const priority_score = scorePriority(`${title} ${summary || ""}`);
    const tags = extractTags(`${title} ${summary || ""}`, category);
    const raw = JSON.stringify({ title: item.title, link: item.link, pubDate: item.pubDate });

    try {
      const result = await pool.query(
        `INSERT INTO signals (source_id, title, url, summary, published_at, category, region, hash, priority_score, tags, raw)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (hash) DO NOTHING`,
        [sourceId, title, itemUrl, summary, publishedAt, category, region, hash, priority_score, tags, raw]
      );
      if (result.rowCount && result.rowCount > 0) inserted++;
      else duplicates++;
    } catch (err: unknown) {
      console.error(`[collector] insert error:`, (err as Error).message);
    }
  }
  return { found, inserted, duplicates };
}

async function collectJson(
  sourceId: string,
  url: string,
  category?: string | null,
  region?: string | null,
  maxItems = MAX_ITEMS_PER_SOURCE
): Promise<{ found: number; inserted: number; duplicates: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let data: unknown;
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } finally {
    clearTimeout(timer);
  }

  let rawItems: unknown[] = [];
  if (Array.isArray(data)) {
    rawItems = data;
  } else if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.items)) rawItems = d.items as unknown[];
    else if (Array.isArray(d.data)) rawItems = d.data as unknown[];
  }

  const items = rawItems.slice(0, maxItems);
  let inserted = 0;
  let duplicates = 0;
  const found = items.length;

  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const title =
      (typeof obj.title === "string" ? obj.title : typeof obj.name === "string" ? obj.name : null)?.trim() ||
      "Untitled JSON item";
    const itemUrl = typeof obj.url === "string" ? obj.url : typeof obj.link === "string" ? obj.link : null;
    const summary =
      typeof obj.summary === "string" ? obj.summary : typeof obj.description === "string" ? obj.description : null;
    const rawDate = obj.published_at || obj.pubDate || obj.date;
    const publishedAt = rawDate && typeof rawDate === "string" ? new Date(rawDate) : null;
    const hash = makeHash(sourceId, title, itemUrl, publishedAt);
    const priority_score = scorePriority(`${title} ${summary || ""}`);
    const tags = extractTags(`${title} ${summary || ""}`, category);

    try {
      const result = await pool.query(
        `INSERT INTO signals (source_id, title, url, summary, published_at, category, region, hash, priority_score, tags, raw)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (hash) DO NOTHING`,
        [sourceId, title, itemUrl, summary, publishedAt, category, region, hash, priority_score, tags, JSON.stringify(obj)]
      );
      if (result.rowCount && result.rowCount > 0) inserted++;
      else duplicates++;
    } catch (err: unknown) {
      console.error(`[collector] insert error:`, (err as Error).message);
    }
  }
  return { found, inserted, duplicates };
}

async function runCycle(): Promise<void> {
  console.log(`[collector] === Cycle started at ${new Date().toISOString()} ===`);
  let sources: Array<{ id: string; name: string; url: string; type: string; category?: string; region?: string }> = [];
  try {
    const { rows } = await pool.query(
      `SELECT id, name, url, type, category, region FROM sources WHERE active = TRUE`
    );
    sources = rows;
  } catch (err: unknown) {
    console.error("[collector] Failed to fetch sources:", (err as Error).message);
    return;
  }

  console.log(`[collector] Sources to check: ${sources.length} | maxPerSource=${MAX_ITEMS_PER_SOURCE} | maxTotal=${MAX_TOTAL_ITEMS_PER_RUN}`);

  let totalInserted = 0;
  let totalFound = 0;
  let totalDuplicates = 0;

  for (const source of sources) {
    if (totalInserted >= MAX_TOTAL_ITEMS_PER_RUN) {
      console.log(`[collector] MAX_TOTAL_ITEMS_PER_RUN (${MAX_TOTAL_ITEMS_PER_RUN}) reached — stopping cycle.`);
      break;
    }

    const remaining = MAX_TOTAL_ITEMS_PER_RUN - totalInserted;
    const effectiveMax = Math.min(MAX_ITEMS_PER_SOURCE, remaining);

    const runResult = await pool.query(
      `INSERT INTO collection_runs (source_id, started_at, status) VALUES ($1, NOW(), 'running') RETURNING id`,
      [source.id]
    );
    const runId = runResult.rows[0].id;

    try {
      let result: { found: number; inserted: number; duplicates: number };
      if (source.type === "json") {
        result = await collectJson(source.id, source.url, source.category, source.region, effectiveMax);
      } else {
        result = await collectRss(source.id, source.url, source.category, source.region, effectiveMax);
      }

      totalFound += result.found;
      totalInserted += result.inserted;
      totalDuplicates += result.duplicates;

      const status = result.found === 0 ? "warning" : "healthy";
      await pool.query(
        `UPDATE sources SET last_checked = NOW(), last_status = $1, last_error = NULL, updated_at = NOW() WHERE id = $2`,
        [status, source.id]
      );
      await pool.query(
        `UPDATE collection_runs SET finished_at = NOW(), status = 'success', items_found = $1, items_inserted = $2, items_duplicate = $3 WHERE id = $4`,
        [result.found, result.inserted, result.duplicates, runId]
      );
      console.log(`[collector] ${source.name}: found=${result.found}, inserted=${result.inserted}, duplicates=${result.duplicates}`);
    } catch (err: unknown) {
      const rawError = (err as Error).message;
      const error = friendlyError(rawError);
      await pool.query(
        `UPDATE sources SET last_checked = NOW(), last_status = 'error', last_error = $1, updated_at = NOW() WHERE id = $2`,
        [error, source.id]
      );
      await pool.query(
        `UPDATE collection_runs SET finished_at = NOW(), status = 'error', error = $1 WHERE id = $2`,
        [error, runId]
      );
      console.error(`[collector] ${source.name} FAILED:`, rawError);
    }
  }

  console.log(`[collector] Cycle complete — found=${totalFound}, inserted=${totalInserted}, duplicates=${totalDuplicates}. Next in ${INTERVAL_SECONDS}s.`);
}

async function main(): Promise<void> {
  console.log(`[collector] Pacific Data Node Collector starting...`);
  console.log(`[collector] Interval=${INTERVAL_SECONDS}s | maxPerSource=${MAX_ITEMS_PER_SOURCE} | maxTotal=${MAX_TOTAL_ITEMS_PER_RUN}`);

  let dbReady = false;
  for (let attempts = 0; attempts < 10; attempts++) {
    try {
      await pool.query("SELECT 1");
      dbReady = true;
      console.log("[collector] Database connected.");
      break;
    } catch {
      console.log(`[collector] Waiting for DB... (attempt ${attempts + 1}/10)`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  if (!dbReady) {
    console.error("[collector] Could not connect to database. Exiting.");
    process.exit(1);
  }

  await runCycle();
  setInterval(runCycle, INTERVAL_SECONDS * 1000);
}

main().catch((err) => {
  console.error("[collector] Fatal error:", err);
  process.exit(1);
});
