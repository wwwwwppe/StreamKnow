import path from "node:path";
import process from "node:process";

import { ResearchRuntime } from "./core/ResearchRuntime.js";
import { parseCliArgs } from "./utils/cli.js";

async function main(): Promise<void> {
  try {
    const input = parseCliArgs(process.argv.slice(2));
    const runtime = new ResearchRuntime({
      rootDir: path.resolve(process.cwd())
    });

    const report = await runtime.run(input);

    console.log(`Report generated: ${report.reportPath}`);
    console.log(`Analysis JSON: ${report.analysisPath}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown CLI error";
    console.error(`StreamKnow failed: ${message}`);
    process.exitCode = 1;
  }
}

void main();
