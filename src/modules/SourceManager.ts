import crypto from "node:crypto";
import path from "node:path";

import type { ResearchSource, ResearchTask } from "../types/index.js";
import { ensureDir, readJsonFile, writeJsonFile } from "../utils/fs.js";
import { extractWebpageContent, sanitizeText } from "../utils/text.js";
import { nowIso } from "../utils/time.js";

interface CachedSourceRecord {
  url: string;
  title: string;
  rawContent: string;
  cleanedContent: string;
  fetchedAt: string;
  notes?: string[];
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
      const source = this.toSource(
        taskId,
        sourceId,
        url,
        cached.title,
        cached.rawContent,
        cached.cleanedContent,
        cached.fetchedAt,
        true,
        cached.notes ?? []
      );
      await this.saveSource(source);
      return source;
    }

    let rawContent = "";
    let cleanedContent = "";
    let title = url;
    const notes: string[] = [];
    let shouldCache = false;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
      }

      rawContent = await response.text();
      const extracted = this.extractFetchedContent(response.headers.get("content-type"), rawContent);
      cleanedContent = extracted.cleanedContent;
      title = extracted.title ?? url;
      shouldCache = true;

      if (!cleanedContent) {
        notes.push("Readable extraction was limited; falling back to a broad text sanitization pass.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown fetch error";
      notes.push(`Fetch failed: ${message}`);
      rawContent = `Unable to fetch ${url}.`;
      cleanedContent = sanitizeText(rawContent);
    }

    const fetchedAt = nowIso();
    const source = this.toSource(
      taskId,
      sourceId,
      url,
      title,
      rawContent,
      cleanedContent,
      fetchedAt,
      false,
      notes
    );

    if (shouldCache) {
      await writeJsonFile(cachedPath, {
        url,
        title,
        rawContent,
        cleanedContent,
        fetchedAt,
        notes
      });
    }
    await this.saveSource(source);
    return source;
  }

  private toSource(
    taskId: string,
    sourceId: string,
    url: string,
    title: string,
    rawContent: string,
    cleanedContent: string,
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
      cleanedContent,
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

  private extractFetchedContent(contentType: string | null, rawContent: string): {
    cleanedContent: string;
    title?: string;
  } {
    if (contentType?.includes("text/html") || /<html[\s>]|<body[\s>]|<article[\s>]|<main[\s>]/i.test(rawContent)) {
      const extracted = extractWebpageContent(rawContent);
      return {
        cleanedContent: extracted.text,
        title: extracted.title
      };
    }

    const cleanedContent = sanitizeText(rawContent);
    const firstLine = cleanedContent.split("\n").find(Boolean);
    return {
      cleanedContent,
      title: firstLine?.slice(0, 120).trim()
    };
  }
}
