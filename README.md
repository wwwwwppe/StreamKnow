# StreamKnow

StreamKnow is a lightweight, event-driven research agent skeleton for phase 1. It takes a topic and optional URLs, collects local-first research inputs, produces a simple structured analysis, and writes a Markdown report with traceable sources.

## Current MVP Scope

The current MVP is intentionally narrow:

- Accept a topic string and one or more URLs from the CLI
- Create a single research task and persist task state locally
- Fetch URL content when available, with cache-first storage under `data/`
- Run a lightweight analysis pass without heavy orchestration
- Generate a Markdown report plus JSON task/source artifacts
- Track a small cost budget for medium/high-cost operations

What it does not do yet:

- Autonomous loops or hourly schedulers
- Multi-agent orchestration
- Heavy RAG, graph databases, Redis, or Postgres
- Production-grade web extraction or advanced model routing

## Folder Structure

```text
StreamKnow/
├─ data/
│  ├─ cache/
│  ├─ reports/
│  ├─ sources/
│  └─ tasks/
├─ scripts/
├─ src/
│  ├─ core/
│  ├─ modules/
│  ├─ types/
│  └─ utils/
├─ tests/
├─ Feature.md
├─ preFeature.md
├─ tool.md
├─ package.json
└─ tsconfig.json
```

## Run The CLI

Install dependencies:

```bash
npm install
```

Run in development:

```bash
npm run dev -- --topic "Open-source browser agents" --url https://example.com
```

Run after building:

```bash
npm run build
npm start -- --topic "Open-source browser agents" --url https://example.com --url https://example.org
```

The CLI writes task metadata, source snapshots, cache entries, and reports into `data/`.

## Notes

- The architecture is event-driven but still deliberately synchronous at the task level for clarity.
- Storage is file-backed for the MVP. `TaskManager` and `SourceManager` can be upgraded to SQLite later without changing the outer flow.
- Network fetches depend on the local runtime environment. Failed fetches are captured as source notes instead of hidden.
