import type { AnalysisResult, AppEvents, ResearchSource, ResearchTask } from "../types/index.js";
import { CostGuard } from "./CostGuard.js";
import { EventBus } from "../core/EventBus.js";
import { nowIso } from "../utils/time.js";

export class Analyzer {
  constructor(
    private readonly eventBus: EventBus<AppEvents>,
    private readonly costGuard: CostGuard
  ) {}

  async analyze(task: ResearchTask, sources: ResearchSource[]): Promise<AnalysisResult> {
    this.costGuard.recordMediumCost("analysis-pass");
    await this.eventBus.emit("cost.medium", { reason: "analysis-pass" });

    const excerpts = sources
      .map((source) => source.cleanedContent)
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 2400);

    const topics = this.extractTopics(task, sources);
    const keyPoints = this.buildKeyPoints(task, sources);
    const evidence = sources.slice(0, 3).map((source) => ({
      sourceId: source.sourceId,
      quote: source.cleanedContent.slice(0, 180) || "No usable content extracted.",
      location: source.location
    }));

    return {
      taskId: task.taskId,
      summary: excerpts
        ? `StreamKnow collected ${sources.length} source(s) for "${task.inputPayload.topic}" and produced a first-pass synthesis from local snapshots.`
        : `StreamKnow created a placeholder analysis for "${task.inputPayload.topic}" with limited source material.`,
      topics,
      keyPoints,
      evidence,
      openQuestions: this.buildOpenQuestions(task, sources),
      confidence: excerpts.length > 800 ? "medium" : "low",
      generatedAt: nowIso()
    };
  }

  private extractTopics(task: ResearchTask, sources: ResearchSource[]): string[] {
    const candidates = new Set<string>();
    candidates.add(task.inputPayload.topic);

    for (const source of sources) {
      const title = source.title.trim();
      if (title && title !== source.location) {
        candidates.add(title);
      }
    }

    return [...candidates].slice(0, 5);
  }

  private buildKeyPoints(task: ResearchTask, sources: ResearchSource[]): string[] {
    const points = [
      `Research task is event-driven and persisted locally under data/ for task ${task.taskId}.`,
      `Collected ${sources.length} source(s) for the current run.`,
      "This MVP uses lightweight heuristics and leaves model-backed analysis as a later upgrade."
    ];

    for (const source of sources) {
      if (source.notes && source.notes.length > 0) {
        points.push(`Source note for ${source.location}: ${source.notes[0]}`);
      }
    }

    return points.slice(0, 6);
  }

  private buildOpenQuestions(task: ResearchTask, sources: ResearchSource[]): string[] {
    const questions = [
      `Which additional sources would improve confidence for "${task.inputPayload.topic}"?`,
      "Should a future version add stronger readability heuristics for noisy HTML pages?",
      "When should the analyzer escalate to a higher-cost model-backed pass?"
    ];

    if (sources.every((source) => source.notes?.some((note) => note.startsWith("Fetch failed")))) {
      questions.unshift("Are the provided URLs reachable from the current runtime environment?");
    }

    return questions;
  }
}
