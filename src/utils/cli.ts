import type { CliInput } from "../types/index.js";

export function parseCliArgs(argv: string[]): CliInput {
  let topic = "";
  const urls: string[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];

    if (current === "--topic" || current === "-t") {
      topic = argv[index + 1] ?? "";
      index += 1;
      continue;
    }

    if (current === "--url" || current === "-u") {
      const url = argv[index + 1];
      if (!url) {
        throw new Error("Missing value after --url");
      }
      urls.push(url);
      index += 1;
      continue;
    }

    if (!current.startsWith("-") && !topic) {
      topic = current;
      continue;
    }

    throw new Error(`Unknown argument: ${current}`);
  }

  if (!topic) {
    throw new Error("A topic is required. Use --topic \"...\" or provide a positional topic.");
  }

  return {
    topic,
    urls
  };
}
