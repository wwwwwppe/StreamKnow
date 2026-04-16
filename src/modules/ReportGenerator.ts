import path from "node:path";

import type {
  AnalysisResult,
  CostSnapshot,
  ReportArtifact,
  ResearchSource,
  ResearchTask
} from "../types/index.js";
import { ensureDir, writeJsonFile, writeTextFile } from "../utils/fs.js";

export class ReportGenerator {
  constructor(private readonly reportsDir: string) {}

  async generate(
    task: ResearchTask,
    sources: ResearchSource[],
    analysis: AnalysisResult,
    cost: CostSnapshot
  ): Promise<ReportArtifact> {
    await ensureDir(this.reportsDir);

    const markdown = this.renderMarkdown(task, sources, analysis, cost);
    const reportPath = path.join(this.reportsDir, `${task.taskId}.md`);
    const analysisPath = path.join(this.reportsDir, `${task.taskId}.analysis.json`);

    await Promise.all([
      writeTextFile(reportPath, markdown),
      writeJsonFile(analysisPath, analysis)
    ]);

    return {
      markdown,
      reportPath,
      analysisPath
    };
  }

  private renderMarkdown(
    task: ResearchTask,
    sources: ResearchSource[],
    analysis: AnalysisResult,
    cost: CostSnapshot
  ): string {
    const topics = analysis.topics.map((topic) => `- ${topic}`).join("\n");
    const keyPoints = analysis.keyPoints.map((point) => `- ${point}`).join("\n");
    const openQuestions = analysis.openQuestions.map((question) => `- ${question}`).join("\n");
    const evidence = analysis.evidence
      .map((item) => `- [${item.sourceId}] ${item.quote.replace(/\n/g, " ")} (${item.location})`)
      .join("\n");
    const sourceList = sources
      .map((source) => `- ${source.sourceId}: ${source.title} (${source.location})`)
      .join("\n");

    return [
      `# Research Report: ${task.inputPayload.topic}`,
      "",
      "## Task",
      `- Task ID: ${task.taskId}`,
      `- Created At: ${task.createdAt}`,
      "- Status: completed",
      "",
      "## Summary",
      analysis.summary,
      "",
      "## Topics",
      topics || "- None",
      "",
      "## Key Points",
      keyPoints || "- None",
      "",
      "## Evidence",
      evidence || "- None",
      "",
      "## Open Questions",
      openQuestions || "- None",
      "",
      "## Sources",
      sourceList || "- None",
      "",
      "## Cost Guard",
      `- Low-cost operations: ${cost.lowCostOperations}`,
      `- Medium-cost operations: ${cost.mediumCostOperations}`,
      `- High-cost operations: ${cost.highCostOperations}`,
      `- High-cost reasons: ${cost.highCostReasons.join(", ") || "None"}`,
      "",
      "## TODO",
      "- Replace heuristic analysis with a model-backed pass behind explicit budget controls.",
      "- Improve fallback extraction for noisy HTML pages and add local document input support.",
      "- Consider SQLite once task/source indexing becomes cumbersome with file-backed storage."
    ].join("\n");
  }
}
