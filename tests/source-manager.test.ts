import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { SourceManager } from "../src/modules/SourceManager.js";
import type { ResearchTask } from "../src/types/index.js";

const sampleTask: ResearchTask = {
  taskId: "task-test",
  inputType: "topic+urls",
  inputPayload: {
    topic: "Readable extraction",
    urls: ["https://example.com/story"]
  },
  createdAt: "2026-04-14T00:00:00.000Z",
  updatedAt: "2026-04-14T00:00:00.000Z",
  status: "created",
  outputPaths: {},
  attempts: 1
};

test("SourceManager fetches HTML, extracts readable text, and caches successful results", async () => {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), "streamknow-source-"));
  const sourceManager = new SourceManager(path.join(rootDir, "sources"), path.join(rootDir, "cache"));
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;

  globalThis.fetch = (async () => {
    fetchCalls += 1;

    return new Response(
      `
        <html>
          <head>
            <title>Readable Story</title>
            <style>.noise { color: red; }</style>
          </head>
          <body>
            <main>
              <article>
                <h1>Readable Story</h1>
                <p>Important paragraph.</p>
                <p>Another useful paragraph.</p>
              </article>
            </main>
            <script>bad()</script>
          </body>
        </html>
      `,
      {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8"
        }
      }
    );
  }) as typeof fetch;

  try {
    const firstRun = await sourceManager.collect(sampleTask);
    assert.equal(fetchCalls, 1);
    assert.equal(firstRun[0]?.title, "Readable Story");
    assert.match(firstRun[0]?.cleanedContent ?? "", /Important paragraph\./);
    assert.doesNotMatch(firstRun[0]?.cleanedContent ?? "", /bad\(\)/);
    assert.match(firstRun[0]?.rawContent ?? "", /<html>/);
    assert.equal(firstRun[0]?.fromCache, false);

    const secondRun = await sourceManager.collect(sampleTask);
    assert.equal(fetchCalls, 1);
    assert.equal(secondRun[0]?.fromCache, true);

    const cachedFiles = await readFile(path.join(rootDir, "cache", await firstCacheFile(rootDir)), "utf8");
    assert.match(cachedFiles, /"cleanedContent":/);
    assert.match(cachedFiles, /Readable Story/);
  } finally {
    globalThis.fetch = originalFetch;
    await rm(rootDir, { recursive: true, force: true });
  }
});

test("SourceManager records fetch failures without caching them", async () => {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), "streamknow-source-fail-"));
  const sourceManager = new SourceManager(path.join(rootDir, "sources"), path.join(rootDir, "cache"));
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async () => {
    throw new Error("network down");
  }) as typeof fetch;

  try {
    const sources = await sourceManager.collect(sampleTask);
    assert.match(sources[0]?.cleanedContent ?? "", /Unable to fetch/);
    assert.match(sources[0]?.notes?.[0] ?? "", /Fetch failed: network down/);

    const cacheEntries = await readdir(path.join(rootDir, "cache"));
    assert.deepEqual(cacheEntries, []);
  } finally {
    globalThis.fetch = originalFetch;
    await rm(rootDir, { recursive: true, force: true });
  }
});

async function firstCacheFile(rootDir: string): Promise<string> {
  const entries = await readdir(path.join(rootDir, "cache"));
  const [firstEntry] = entries;

  if (!firstEntry) {
    throw new Error("No cache file found.");
  }

  return firstEntry;
}
