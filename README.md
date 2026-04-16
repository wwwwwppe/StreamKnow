# StreamKnow

StreamKnow is a lightweight, event-driven research agent skeleton for phase 1. It takes a topic and optional URLs, collects local-first research inputs, produces a simple structured analysis, and writes a Markdown report with traceable sources.

## Current MVP Scope

The current MVP is intentionally narrow:

- Accept a topic string and one or more URLs from the CLI
- Create a single research task and persist task state locally
- Fetch real webpage content for URL inputs, extract readable text, and store cache/source artifacts under `data/`
- Run a lightweight analysis pass without heavy orchestration
- Generate a Markdown report plus JSON task/source artifacts
- Track a small cost budget for medium/high-cost operations

What it does not do yet:

- Autonomous loops or hourly schedulers
- Multi-agent orchestration
- Heavy RAG, graph databases, Redis, or Postgres
- Browser-rendered JS extraction, login/session scraping, or advanced model routing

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

For URL inputs, StreamKnow now:

- Performs a real HTTP fetch with the local Node runtime
- Stores the original response body as `rawContent`
- Extracts a readable text snapshot into `cleanedContent`
- Reuses successful fetches from `data/cache/`
- Records fetch failures in source notes without caching the failure

## Web Fetching Notes

The webpage fetcher is intentionally lightweight:

- HTML pages use a simple extraction pass that prefers `<main>` or `<article>` when present
- Scripts, styles, templates, SVGs, and obvious markup noise are removed before text extraction
- If no strong article region is found, StreamKnow falls back to a broad HTML-to-text sanitization pass
- Plain text responses are stored directly after whitespace cleanup

Current limitations:

- It does not execute JavaScript, so heavily client-rendered pages may return thin content
- It does not do site-specific extraction or full readability scoring
- It may keep some navigation/footer text on messy pages when the fallback path is used

## Notes

- The architecture is event-driven but still deliberately synchronous at the task level for clarity.
- Storage is file-backed for the MVP. `TaskManager` and `SourceManager` can be upgraded to SQLite later without changing the outer flow.
- Network fetches depend on the local runtime environment. Failed fetches are captured as source notes instead of hidden.
