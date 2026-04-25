-- Pacific Data Node — Database Initialization
-- Run automatically on first postgres container start

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────
-- SOURCES
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sources (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  url           TEXT NOT NULL UNIQUE,
  type          TEXT NOT NULL DEFAULT 'rss',
  category      TEXT,
  region        TEXT,
  active        BOOLEAN DEFAULT TRUE,
  is_default    BOOLEAN DEFAULT FALSE,
  last_checked  TIMESTAMPTZ,
  last_status   TEXT DEFAULT 'never_checked',
  last_error    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- SIGNALS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS signals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id       UUID REFERENCES sources(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  url             TEXT,
  summary         TEXT,
  published_at    TIMESTAMPTZ,
  fetched_at      TIMESTAMPTZ DEFAULT NOW(),
  category        TEXT,
  region          TEXT,
  hash            TEXT UNIQUE NOT NULL,
  priority_score  INTEGER DEFAULT 0,
  tags            TEXT[],
  raw             JSONB,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- COLLECTION RUNS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS collection_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id       UUID REFERENCES sources(id) ON DELETE CASCADE,
  started_at      TIMESTAMPTZ DEFAULT NOW(),
  finished_at     TIMESTAMPTZ,
  status          TEXT,
  items_found     INTEGER DEFAULT 0,
  items_inserted  INTEGER DEFAULT 0,
  items_duplicate INTEGER DEFAULT 0,
  error           TEXT
);

-- ─────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_signals_published_at   ON signals(published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_signals_fetched_at     ON signals(fetched_at DESC);
CREATE INDEX IF NOT EXISTS idx_signals_hash           ON signals(hash);
CREATE INDEX IF NOT EXISTS idx_signals_category       ON signals(category);
CREATE INDEX IF NOT EXISTS idx_sources_active         ON sources(active);
CREATE INDEX IF NOT EXISTS idx_sources_is_default     ON sources(is_default);
CREATE INDEX IF NOT EXISTS idx_runs_started_at        ON collection_runs(started_at DESC);

-- ─────────────────────────────────────────────
-- MIGRATION SAFETY (upgrade without full reset)
-- ─────────────────────────────────────────────
ALTER TABLE sources ADD COLUMN IF NOT EXISTS is_default BOOLEAN DEFAULT FALSE;
ALTER TABLE collection_runs ADD COLUMN IF NOT EXISTS items_duplicate INTEGER DEFAULT 0;

-- ─────────────────────────────────────────────
-- VALIDATED ACTIVE DEFAULT SOURCES
-- Tested: HTTP 200 + RSS/Atom items confirmed
-- Uses ON CONFLICT DO UPDATE to preserve user-set active flag on upgrades,
-- only setting is_default = TRUE so the source appears in the library.
-- ─────────────────────────────────────────────
INSERT INTO sources (name, url, type, category, region, active, is_default)
VALUES
  -- General News
  ('NPR Top News',          'https://feeds.npr.org/1001/rss.xml',                                                                  'rss', 'General News',  'US',     TRUE, TRUE),
  ('NPR Politics',          'https://feeds.npr.org/1014/rss.xml',                                                                  'rss', 'Policy',        'US',     TRUE, TRUE),
  ('NPR Science',           'https://feeds.npr.org/1007/rss.xml',                                                                  'rss', 'Science',       'US',     TRUE, TRUE),
  ('BBC World News',        'https://feeds.bbci.co.uk/news/world/rss.xml',                                                         'rss', 'World',         'Global', TRUE, TRUE),

  -- Government (validated working URLs)
  ('White House',           'https://www.whitehouse.gov/briefings-statements/feed/',                                               'rss', 'Government',    'US',     TRUE, TRUE),
  ('Federal Register',      'https://www.federalregister.gov/api/v1/articles.rss?',                                               'rss', 'Government',    'US',     TRUE, TRUE),
  ('GovInfo Daily Comp.',   'https://www.govinfo.gov/rss/dcpd.xml',                                                               'rss', 'Government',    'US',     TRUE, TRUE),
  ('GovInfo Cong. Record',  'https://www.govinfo.gov/rss/crecb.xml',                                                              'rss', 'Policy',        'US',     TRUE, TRUE),
  ('DOJ News',              'https://www.justice.gov/news/rss',                                                                    'rss', 'Government',    'US',     TRUE, TRUE),
  ('GAO Reports',           'https://www.gao.gov/rss/reports.xml',                                                                'rss', 'Government',    'US',     TRUE, TRUE),

  -- Defense
  ('DOD News',              'https://www.defense.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945&max=10',            'rss', 'Defense',       'US',     TRUE, TRUE),

  -- Science & Technology
  ('NASA Breaking News',    'https://www.nasa.gov/rss/dyn/breaking_news.rss',                                                     'rss', 'Science',       'US',     TRUE, TRUE),
  ('NIST News',             'https://www.nist.gov/news-events/news/rss.xml',                                                      'rss', 'Technology',    'US',     TRUE, TRUE),
  ('NSF News',              'https://www.nsf.gov/rss/rss_www_news.xml',                                                           'rss', 'Science',       'US',     TRUE, TRUE),
  ('CDC Updates',           'https://tools.cdc.gov/api/v2/resources/media/403372.rss',                                            'rss', 'Science',       'US',     TRUE, TRUE),
  ('MIT News',              'https://news.mit.edu/rss/feed',                                                                       'rss', 'Science',       'Global', TRUE, TRUE),
  ('Science Daily',         'https://www.sciencedaily.com/rss/all.xml',                                                           'rss', 'Science',       'Global', TRUE, TRUE),
  ('Ars Technica',          'https://feeds.arstechnica.com/arstechnica/index/',                                                   'rss', 'Technology',    'Global', TRUE, TRUE),
  ('Hacker News',           'https://hnrss.org/frontpage',                                                                        'rss', 'Technology',    'Global', TRUE, TRUE),

  -- Cybersecurity
  ('CISA Alerts',           'https://www.cisa.gov/uscert/ncas/alerts.xml',                                                        'rss', 'Cybersecurity', 'US',     TRUE, TRUE),
  ('CISA News',             'https://www.cisa.gov/news.xml',                                                                      'rss', 'Cybersecurity', 'US',     TRUE, TRUE),
  ('Krebs on Security',     'https://krebsonsecurity.com/feed/',                                                                  'rss', 'Cybersecurity', 'Global', TRUE, TRUE),
  ('Schneier on Security',  'https://www.schneier.com/feed/',                                                                     'rss', 'Cybersecurity', 'Global', TRUE, TRUE),

  -- Economy & Finance
  ('Federal Reserve',       'https://www.federalreserve.gov/feeds/press_all.xml',                                                 'rss', 'Economy',       'US',     TRUE, TRUE),
  ('BLS News Release',      'https://www.bls.gov/feed/bls_latest.rss',                                                           'rss', 'Economy',       'US',     TRUE, TRUE),
  ('SEC EDGAR Current',     'https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=&dateb=&owner=include&count=40&output=atom', 'rss', 'Economy', 'US', TRUE, TRUE),

  -- Infrastructure & Emergency
  ('USGS Earthquakes M4.5+','https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.atom',                           'rss', 'Infrastructure','Global', TRUE, TRUE)

ON CONFLICT (url) DO UPDATE SET is_default = TRUE;

-- ─────────────────────────────────────────────
-- INACTIVE LIBRARY SOURCES
-- Feed URLs that were dead or inaccessible at time of validation.
-- Kept in the library so operators can review and enable if their
-- agency updates the feed URL. Not collected by default.
-- ─────────────────────────────────────────────
INSERT INTO sources (name, url, type, category, region, active, is_default, last_status, last_error)
VALUES
  ('State Department',      'https://www.state.gov/feed/',                                              'rss', 'Government',    'US',     FALSE, TRUE, 'needs_review', 'Feed returned HTML — no RSS items found. Verify current feed URL.'),
  ('DHS News',              'https://www.dhs.gov/sites/default/files/feeds/news.xml',                  'rss', 'Government',    'US',     FALSE, TRUE, 'needs_review', 'HTTP 404 — feed URL no longer active.'),
  ('FTC Press Releases',    'https://www.ftc.gov/feeds/press-release-rss.xml',                         'rss', 'Government',    'US',     FALSE, TRUE, 'needs_review', 'HTTP 404 — feed URL no longer active.'),
  ('FEMA News',             'https://www.fema.gov/feeds/news.xml',                                     'rss', 'Government',    'US',     FALSE, TRUE, 'needs_review', 'HTTP 404 — feed URL no longer active.'),
  ('CISA Advisories',       'https://www.cisa.gov/uscert/ncas/advisories.xml',                         'rss', 'Cybersecurity', 'US',     FALSE, TRUE, 'needs_review', 'HTTP 404 — replaced by CISA News (cisa.gov/news.xml).'),
  ('US Treasury',           'https://home.treasury.gov/system/files/treasury-news-feed.xml',           'rss', 'Economy',       'US',     FALSE, TRUE, 'needs_review', 'HTTP 404 — feed URL no longer active.'),
  ('EIA Energy News',       'https://www.eia.gov/rss/news.xml',                                        'rss', 'Energy',        'US',     FALSE, TRUE, 'needs_review', 'HTTP 404 — feed URL no longer active.'),
  ('NOAA News',             'https://www.noaa.gov/media-release/feed',                                 'rss', 'Infrastructure','US',     FALSE, TRUE, 'needs_review', 'HTTP 403 — access forbidden.'),
  ('EPA News Releases',     'https://www.epa.gov/newsreleases/search/rss',                             'rss', 'Government',    'US',     FALSE, TRUE, 'needs_review', 'HTTP 202 — feed pending/async, no items returned.')

ON CONFLICT (url) DO UPDATE
  SET is_default   = TRUE,
      active       = EXCLUDED.active,
      last_status  = EXCLUDED.last_status,
      last_error   = EXCLUDED.last_error;
