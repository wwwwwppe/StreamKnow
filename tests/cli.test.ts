import test from "node:test";
import assert from "node:assert/strict";

import { parseCliArgs } from "../src/utils/cli.js";
import { extractWebpageContent, sanitizeText } from "../src/utils/text.js";

test("parseCliArgs handles explicit topic and repeated URLs", () => {
  const parsed = parseCliArgs([
    "--topic",
    "Agent tooling",
    "--url",
    "https://example.com",
    "--url",
    "https://example.org"
  ]);

  assert.equal(parsed.topic, "Agent tooling");
  assert.deepEqual(parsed.urls, ["https://example.com", "https://example.org"]);
});

test("parseCliArgs accepts a positional topic", () => {
  const parsed = parseCliArgs(["Research automation"]);
  assert.equal(parsed.topic, "Research automation");
  assert.deepEqual(parsed.urls, []);
});

test("sanitizeText normalizes whitespace without stripping text", () => {
  const sanitized = sanitizeText("<html><head><title>X</title><style>.a{}</style></head><body><h1>Hello</h1><script>bad()</script></body></html>");
  assert.equal(sanitized, "<html><head><title>X</title><style>.a{}</style></head><body><h1>Hello</h1><script>bad()</script></body></html>");
});

test("extractWebpageContent prefers readable article text", () => {
  const extracted = extractWebpageContent(`
    <html>
      <head>
        <title>Example Story</title>
        <style>.hidden { display: none; }</style>
      </head>
      <body>
        <header>Navigation</header>
        <main>
          <article>
            <h1>Example Story</h1>
            <p>First paragraph with&nbsp;useful text.</p>
            <p>Second paragraph with more detail.</p>
          </article>
        </main>
        <script>console.log("noise")</script>
      </body>
    </html>
  `);

  assert.equal(extracted.title, "Example Story");
  assert.match(extracted.text, /First paragraph with useful text\./);
  assert.match(extracted.text, /Second paragraph with more detail\./);
  assert.doesNotMatch(extracted.text, /console\.log/);
});
