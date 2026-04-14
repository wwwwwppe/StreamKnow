import path from "node:path";

import type { CliInput, ReportArtifact, ResearchTask, TaskStatus } from "../types/index.js";
import { ensureDir, readJsonFile, writeJsonFile } from "../utils/fs.js";
import { createTaskId } from "../utils/id.js";
import { nowIso } from "../utils/time.js";

export class TaskManager {
  constructor(private readonly tasksDir: string) {}

  async createTask(input: CliInput): Promise<ResearchTask> {
    await ensureDir(this.tasksDir);

    const task: ResearchTask = {
      taskId: createTaskId(),
      inputType: input.urls.length > 0 ? "topic+urls" : "topic",
      inputPayload: input,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      status: "created",
      outputPaths: {},
      attempts: 1
    };

    await this.save(task);
    return task;
  }

  async updateStatus(taskId: string, status: TaskStatus): Promise<ResearchTask> {
    const task = await this.getTask(taskId);
    task.status = status;
    task.updatedAt = nowIso();
    await this.save(task);
    return task;
  }

  async completeTask(taskId: string, report: ReportArtifact): Promise<ResearchTask> {
    const task = await this.getTask(taskId);
    task.status = "completed";
    task.updatedAt = nowIso();
    task.outputPaths = {
      report: report.reportPath,
      analysis: report.analysisPath
    };
    await this.save(task);
    return task;
  }

  async failTask(taskId: string, error: string): Promise<ResearchTask> {
    const task = await this.getTask(taskId);
    task.status = "failed";
    task.error = error;
    task.updatedAt = nowIso();
    await this.save(task);
    return task;
  }

  private async getTask(taskId: string): Promise<ResearchTask> {
    const taskPath = path.join(this.tasksDir, `${taskId}.json`);
    const task = await readJsonFile<ResearchTask>(taskPath);

    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    return task;
  }

  private async save(task: ResearchTask): Promise<void> {
    const taskPath = path.join(this.tasksDir, `${task.taskId}.json`);
    await writeJsonFile(taskPath, task);
  }
}
