# PACIFIC DATA NODE

**Public Signal Collection, Source Health Monitoring, and Data Visualization**

Pacific Data Node is a self-hosted, Docker-first data collection and intelligence dashboard. It collects real-time signals from public RSS and JSON feeds, normalizes and deduplicates them, stores them in Postgres, and visualizes them in a dark terminal-style dashboard.

---

## Requirements

- Docker 24+ with Docker Compose v2
- 512 MB RAM minimum
- Internet access for feed collection

---

## Quick Start (Docker)

```bash
# 1. Clone the repo
git clone https://github.com/your-org/pacific-data-node.git
cd pacific-data-node

# 2. Set up environment
cp .env.example .env

# 3. Edit your password (important!)
nano .env  # Change POSTGRES_PASSWORD

# 4. Start all services
docker compose up --build -d

# 5. Open the dashboard
open http://localhost:8095
```

---

## Ports

| Service       | Port     | URL                          |
|---------------|----------|------------------------------|
| Dashboard     | 8095     | http://localhost:8095        |
| API           | 8088     | http://localhost:8088/health |
| Postgres      | internal | pacific-postgres:5432        |

---

## Environment Variables

See `.env.example` for all variables.

| Variable                    | Default                       | Description                               |
|-----------------------------|-------------------------------|-------------------------------------------|
| `POSTGRES_DB`               | `pacific_data`                | Database name                             |
| `POSTGRES_USER`             | `pacific`                     | DB user                                   |
| `POSTGRES_PASSWORD`         | `change_this_password`        | DB password — **change this**             |
| `API_PORT`                  | `8088`                        | API listen port                           |
| `COLLECT_INTERVAL_SECONDS`  | `300`                         | How often the collector runs (seconds)    |
| `MAX_ITEMS_PER_SOURCE`      | `100`                         | Max items pulled per source per run       |
| `MAX_TOTAL_ITEMS_PER_RUN`   | `1500`                        | Max total items inserted per run          |
| `VITE_API_URL`              | `http://localhost:8088`       | API URL used by dashboard (dev)           |

---

## Services

| Container            | Role                                    |
|----------------------|-----------------------------------------|
| `pacific-postgres`   | PostgreSQL 16 database                  |
| `pacific-api`        | Express API + on-demand collection      |
| `pacific-collector`  | Background RSS/JSON collection worker   |
| `pacific-dashboard`  | React dashboard served via nginx        |

---

## Default Public Sources

On first launch, Pacific Data Node includes a set of default public RSS sources so the system can begin collecting immediately. These can be removed or replaced at any time from the dashboard.

Default sources include feeds from NPR, BBC, NASA, NIST, MIT, CISA, Federal Reserve, DOJ, DOD, DHS, State Department, White House, Federal Register, GovInfo, FTC, FEMA, USGS, EIA, BLS, SEC, Krebs on Security, Schneier on Security, Ars Technica, Hacker News, and more.

To restore missing default sources after deletion, use the **Reset Defaults** button in the Source Health panel.

---

## Source Pack Management

The dashboard Source Health panel provides:

- **All / Default / Custom** filter tabs — view only default public sources or only custom-added sources
- **Reset Defaults** button — inserts any missing default sources without affecting custom sources or existing signal data

---

## Collection Volume

| Config                     | Default | Description                          |
|----------------------------|---------|--------------------------------------|
| `MAX_ITEMS_PER_SOURCE`     | 100     | Max items fetched per source per run |
| `MAX_TOTAL_ITEMS_PER_RUN`  | 1500    | Total insertion ceiling per run      |

Deduplication is applied before insertion. Repeated collection of the same feed will skip already-stored signals. The dashboard Collect Now result shows sources checked, items found, items inserted, and duplicates skipped.

---

## How to Add a Source

**Via the dashboard:**
1. Open http://localhost:8095
2. Use the **Add Source** form
3. Enter Name, URL, Type (RSS or JSON), Category, Region

**Via the API:**
```bash
curl -X POST http://localhost:8088/sources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Feed",
    "url": "https://example.com/feed.rss",
    "type": "rss",
    "category": "Technology",
    "region": "US"
  }'
```

---

## How to Trigger Collection

**Via the dashboard:** Click **Collect Now** in the header.

**Via the API:**
```bash
# Collect all sources
curl -X POST http://localhost:8088/collect-now

# Collect one source
curl -X POST http://localhost:8088/collect-now \
  -H "Content-Type: application/json" \
  -d '{"sourceId": "your-source-uuid"}'
```

The collector also runs automatically every `COLLECT_INTERVAL_SECONDS` (default: 5 minutes).

---

## Dashboard Navigation

The dashboard uses a left-rail navigation with 8 workspace sections:

| Section | Description |
|---|---|
| **Overview** | Executive summary — key metrics, signal velocity chart, priority distribution, latest signals, source health, recent run summary |
| **Visuals** | Chart workspace — signal velocity, category breakdown, top sources, top tags, priority distribution, source health matrix |
| **Signals** | Full signal explorer — search, filter by category/region/severity, paginated (25/50/100), CSV export, signal detail drawer |
| **Sources** | Source library — add custom sources, enable/disable, view errors, reset defaults |
| **Protocols** | 10 built-in watch protocols — activate to filter the signal stream by domain |
| **Briefs** | Signal brief builder — printable intelligence brief from current data |
| **Runs** | Collection run history — status, inserted, duplicates, errors, duration |
| **Tools** | Maintenance — reset sources, retry/disable errors, export data, API reference |

---

## Watch Protocols

10 built-in protocols filter the signal stream by intelligence domain:

- **All Signals** — Every collected signal
- **Cyberwatch** — Cyber threats, vulnerabilities, security advisories
- **Govwatch** — Government, policy, legislation, regulation
- **Techwatch** — Technology developments and research
- **Orbitwatch** — Science and space developments
- **Conflictwatch** — Defense, military, and conflict signals
- **Marketwatch** — Economy and financial signals
- **Infrawatch** — Infrastructure and energy
- **Justicewatch** — Justice and law enforcement
- **Fieldwatch** — General news and world events

Select a protocol from the Protocols page and navigate to Signals to begin monitoring.

---

## Signal Brief

Navigate to **Briefs** in the left rail to open the brief builder. It generates a structured intelligence brief from current live data:

- Collection metrics (signals 24h/7d/30d, inserted, duplicates skipped)
- Priority signals table with links
- Category breakdown
- Source health table
- Operator notes

Export options: **Print / Save PDF**, **Download TXT**, **Download JSON**, **Copy**.

---

## Docker Commands

```bash
# Start (detached)
docker compose up --build -d

# View API logs
docker compose logs -f pacific-api

# View collector logs
docker compose logs -f pacific-collector

# View all logs
docker compose logs -f

# Service status
docker compose ps

# Stop all services
docker compose down

# Stop and remove volumes (destroys data!)
docker compose down -v
```

---

## API Endpoints

| Method | Path                     | Description                            |
|--------|--------------------------|----------------------------------------|
| GET    | /health                  | Health check + DB status               |
| GET    | /sources                 | List all sources                       |
| POST   | /sources                 | Create a source                        |
| PATCH  | /sources/:id             | Update a source                        |
| DELETE | /sources/:id             | Delete a source + signals              |
| POST   | /sources/reset-defaults  | Restore missing default public sources |
| GET    | /signals                 | List signals (filterable, paginated)   |
| GET    | /stats                   | Aggregated statistics                  |
| POST   | /collect-now             | Trigger immediate collection           |
| GET    | /runs                    | Recent collection runs                 |

---

## Development Mode (without Docker)

### API
```bash
cd api && npm install && npm run dev
```

### Collector
```bash
cd collector && npm install && npm run dev
```

### Dashboard (Vite dev server with /api proxy)
```bash
cd dashboard && npm install && npm run dev
```

Set `DATABASE_URL` in your environment to point at a local Postgres instance.

---

## CasaOS / Zima Deployment

1. SSH into your Zima device and clone the repository
2. `cp .env.example .env` and set a strong `POSTGRES_PASSWORD`
3. `docker compose up --build -d`
4. Open `http://ZIMA-IP:8095`

All services use `restart: unless-stopped` and will restart automatically after reboot.

---

## Troubleshooting

**Dashboard shows "API unavailable":**
- `docker compose ps` — check all containers are running
- `docker compose logs pacific-api` — check API logs
- On remote host, set `VITE_API_URL=http://HOST-IP:8088` in `.env` and rebuild

**Collector not collecting:**
- `docker compose logs pacific-collector`
- Click **Collect Now** in the dashboard
- Verify sources are enabled (Active = ON) in Source Health

**Postgres fails to start:**
- `docker volume ls` — check for stale volumes
- `docker compose down -v` — remove volumes and start fresh

**Feeds returning errors:**
- Check the **Last Error** column in Source Health
- Some feeds may rate-limit or block automated requests
- Failed sources do not block collection from other sources

---

## Project Structure

```
pacific-data-node/
├─ docker-compose.yml        # All services
├─ .env.example              # Environment template
├─ README.md                 # This file
├─ api/                      # Express API server (TypeScript)
│  ├─ Dockerfile
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/
│     ├─ index.ts            # Routes + server
│     ├─ db.ts               # Postgres pool
│     └─ collect.ts          # Collection logic
├─ collector/                # Background collection worker (TypeScript)
│  ├─ Dockerfile
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/index.ts
├─ dashboard/                # React + Vite + Tailwind frontend
│  ├─ Dockerfile
│  ├─ package.json
│  ├─ vite.config.ts
│  └─ src/
│     ├─ App.tsx             # Shell — nav rail + page routing
│     ├─ api.ts              # API client
│     ├─ index.css           # Global styles + print CSS
│     ├─ constants/          # Watch protocols
│     ├─ hooks/              # Data fetching hooks
│     ├─ pages/              # One component per nav section
│     └─ components/         # Shared UI components
└─ postgres/
   └─ init.sql               # Schema + seed sources
```

---

## Future Roadmap

- Alert rules for high-priority signal keywords
- Email / webhook notifications
- Map layer for geo-tagged signals
- AI-generated signal summaries
- API key authentication
- WebSocket live signal feed
