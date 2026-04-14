import crypto from "node:crypto";
import path from "node:path";

import type { ResearchSource, ResearchTask } from "../types/index.js";
import { ensureDir, readJsonFile, writeJsonFile } from "../utils/fs.js";
import { sanitizeText } from "../utils/text.js";
import { nowIso } from "../utils/time.js";

interface CachedSourceRecord {
  url: string;
  title: string;
  content: string;
  fetchedAt: string;
}

export class SourceManager {
  constructor(
    private readonly sourcesDir: string,
    private readonly cacheDir: string
  ) {}

  async collect(task: ResearchTask): Promise<ResearchSource[]> {
    await Promise.all([ensureDir(this.sourcesDir), ensureDir(this.cacheDir)]);

    const sources: ResearchSource[] = [];

    if (task.inputPayload.urls.length === 0) {
      sources.push(this.createTopicSeed(task));
    }

    for (const url of task.inputPayload.urls) {
      sources.push(await this.collectUrl(task.taskId, url));
    }

    return sources;
  }

  private createTopicSeed(task: ResearchTask): ResearchSource {
    return {
      sourceId: `${task.taskId}-topic`,
      taskId: task.taskId,
      title: `Topic seed: ${task.inputPayload.topic}`,
      location: "local://topic-input",
      kind: "url",
      rawContent: task.inputPayload.topic,
      cleanedContent: sanitizeText(task.inputPayload.topic),
      fetchedAt: nowIso(),
      fromCache: false,
      notes: ["No URLs provided. Analysis is based on the topic input only."]
    };
  }

  private async collectUrl(taskId: string, url: string): Promise<ResearchSource> {
    const cacheKey = this.createCacheKey(url);
    const cachedPath = path.join(this.cacheDir, `${cacheKey}.json`);
    const sourceId = `${taskId}-${cacheKey.slice(0, 8)}`;
    const cached = await readJsonFile<CachedSourceRecord>(cachedPath);

    if (cached) {
      const source = this.toSource(taskId, sourceId, url, cached.title, cached.content, cached.fetchedAt, true);
      await this.saveSource(source);
      return source;
    }

    let rawContent = "";
    let title = url;
    const notes: string[] = [];

    try {
      const response = await fetch(url);
      rawContent = await response.text();
      title = this.extractTitle(rawContent) ?? url;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown fetch error";
      notes.push(`Fetch failed: ${message}`);
      rawContent = `Unable to fetch ${url}.`;
    }

    const fetchedAt = nowIso();
    const source = this.toSource(taskId, sourceId, url, title, rawContent, fetchedAt, false, notes);

    await writeJsonFile(cachedPath, {
      url,
      title,
      content: rawContent,
      fetchedAt
    });
    await this.saveSource(source);
    return source;
  }

  private toSource(
    taskId: string,
    sourceId: string,
    url: string,
    title: string,
    rawContent: string,
    fetchedAt: string,
    fromCache: boolean,
    notes: string[] = []
  ): ResearchSource {
    return {
      sourceId,
      taskId,
      title,
      location: url,
      kind: "url",
      rawContent,
      cleanedContent: sanitizeText(rawContent),
      fetchedAt,
      fromCache,
      notes
    };
  }

  private async saveSource(source: ResearchSource): Promise<void> {
    const outputPath = path.join(this.sourcesDir, `${source.sourceId}.json`);
    await writeJsonFile(outputPath, source);
  }

  private createCacheKey(url: string): string {
    return crypto.createHash("sha256").update(url).digest("hex");
  }

  private extractTitle(input: string): string | undefined {
    const match = input.match(/<title[^>]*>(.*?)<\/title>/is);
    return match?.[1]?.trim();
  }
}
