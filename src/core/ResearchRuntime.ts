import path from "node:path";

import { EventBus } from "./EventBus.js";
import { Analyzer } from "../modules/Analyzer.js";
import { CostGuard } from "../modules/CostGuard.js";
import { ReportGenerator } from "../modules/ReportGenerator.js";
import { SourceManager } from "../modules/SourceManager.js";
import { TaskManager } from "../modules/TaskManager.js";
import type { AppEvents, CliInput, ReportArtifact } from "../types/index.js";
import { ensureDir } from "../utils/fs.js";

export interface RuntimeOptions {
  rootDir: string;
}

export class ResearchRuntime {
  private readonly eventBus = new EventBus<AppEvents>();
  private readonly taskManager: TaskManager;
  private readonly sourceManager: SourceManager;
  private readonly analyzer: Analyzer;
  private readonly reportGenerator: ReportGenerator;
  private readonly costGuard = new CostGuard();

  constructor(private readonly options: RuntimeOptions) {
    const dataDir = path.join(options.rootDir, "data");

    this.taskManager = new TaskManager(path.join(dataDir, "tasks"));
    this.sourceManager = new SourceManager(path.join(dataDir, "sources"), path.join(dataDir, "cache"));
    this.analyzer = new Analyzer(this.eventBus, this.costGuard);
    this.reportGenerator = new ReportGenerator(path.join(dataDir, "reports"));

    this.registerHandlers();
  }

  async run(input: CliInput): Promise<ReportArtifact> {
    await this.ensureLayout();

    const task = await this.taskManager.createTask(input);
    let artifact: ReportArtifact | undefined;
    let failureMessage: string | undefined;

    this.eventBus.on("task.completed", async ({ report }) => {
      artifact = report;
    });
    this.eventBus.on("task.failed", async ({ error }) => {
      failureMessage = error;
    });

    await this.eventBus.emit("task.created", { task });

    if (failureMessage) {
      throw new Error(failureMessage);
    }

    if (!artifact) {
      throw new Error("Task completed without a report artifact.");
    }

    return artifact;
  }

  private async ensureLayout(): Promise<void> {
    await Promise.all([
      ensureDir(path.join(this.options.rootDir, "data", "tasks")),
      ensureDir(path.join(this.options.rootDir, "data", "sources")),
      ensureDir(path.join(this.options.rootDir, "data", "reports")),
      ensureDir(path.join(this.options.rootDir, "data", "cache"))
    ]);
  }

  private registerHandlers(): void {
    this.eventBus.on("task.created", async ({ task }) => {
      await this.taskManager.updateStatus(task.taskId, "collecting");
      await this.eventBus.emit("collection.requested", { task });
    });

    this.eventBus.on("collection.requested", async ({ task }) => {
      try {
        const sources = await this.sourceManager.collect(task);
        await this.eventBus.emit("collection.completed", { task, sources });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown collection failure";
        const failedTask = await this.taskManager.failTask(task.taskId, message);
        await this.eventBus.emit("task.failed", { task: failedTask, error: message });
      }
    });

    this.eventBus.on("collection.completed", async ({ task, sources }) => {
      await this.taskManager.updateStatus(task.taskId, "analyzing");
      await this.eventBus.emit("analysis.requested", { task, sources });
    });

    this.eventBus.on("analysis.requested", async ({ task, sources }) => {
      try {
        const analysis = await this.analyzer.analyze(task, sources);
        await this.eventBus.emit("analysis.completed", { task, sources, analysis });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown analysis failure";
        const failedTask = await this.taskManager.failTask(task.taskId, message);
        await this.eventBus.emit("task.failed", { task: failedTask, error: message });
      }
    });

    this.eventBus.on("analysis.completed", async ({ task, sources, analysis }) => {
      await this.taskManager.updateStatus(task.taskId, "reporting");
      await this.eventBus.emit("report.requested", { task, sources, analysis });
    });

    this.eventBus.on("report.requested", async ({ task, sources, analysis }) => {
      try {
        const report = await this.reportGenerator.generate(task, sources, analysis, this.costGuard.snapshot());
        const completedTask = await this.taskManager.completeTask(task.taskId, report);
        await this.eventBus.emit("task.completed", { task: completedTask, report });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown report failure";
        const failedTask = await this.taskManager.failTask(task.taskId, message);
        await this.eventBus.emit("task.failed", { task: failedTask, error: message });
      }
    });
  }
}
