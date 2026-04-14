export type TaskStatus = "created" | "collecting" | "analyzing" | "reporting" | "completed" | "failed";

export interface CliInput {
  topic: string;
  urls: string[];
}

export interface ResearchTask {
  taskId: string;
  inputType: "topic" | "urls" | "topic+urls";
  inputPayload: CliInput;
  createdAt: string;
  updatedAt: string;
  status: TaskStatus;
  outputPaths: {
    report?: string;
    analysis?: string;
  };
  attempts: number;
  error?: string;
}

export interface ResearchSource {
  sourceId: string;
  taskId: string;
  title: string;
  location: string;
  kind: "url";
  rawContent: string;
  cleanedContent: string;
  fetchedAt: string;
  fromCache: boolean;
  notes?: string[];
}

export interface AnalysisResult {
  taskId: string;
  summary: string;
  topics: string[];
  keyPoints: string[];
  evidence: Array<{
    sourceId: string;
    quote: string;
    location: string;
  }>;
  openQuestions: string[];
  confidence: "low" | "medium" | "high";
  generatedAt: string;
}

export interface CostSnapshot {
  lowCostOperations: number;
  mediumCostOperations: number;
  highCostOperations: number;
  highCostReasons: string[];
}

export interface ReportArtifact {
  markdown: string;
  reportPath: string;
  analysisPath: string;
}

export interface AppEvents {
  "task.created": { task: ResearchTask };
  "task.failed": { task: ResearchTask; error: string };
  "task.completed": { task: ResearchTask; report: ReportArtifact };
  "collection.requested": { task: ResearchTask };
  "collection.completed": { task: ResearchTask; sources: ResearchSource[] };
  "analysis.requested": { task: ResearchTask; sources: ResearchSource[] };
  "analysis.completed": { task: ResearchTask; sources: ResearchSource[]; analysis: AnalysisResult };
  "report.requested": { task: ResearchTask; sources: ResearchSource[]; analysis: AnalysisResult };
  "cost.medium": { reason: string };
  "cost.high": { reason: string };
}
