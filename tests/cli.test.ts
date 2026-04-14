import test from "node:test";
import assert from "node:assert/strict";

import { parseCliArgs } from "../src/utils/cli.js";
import { sanitizeText } from "../src/utils/text.js";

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

test("sanitizeText removes basic HTML noise", () => {
  const sanitized = sanitizeText("<html><head><title>X</title><style>.a{}</style></head><body><h1>Hello</h1><script>bad()</script></body></html>");
  assert.equal(sanitized, "X Hello");
});
