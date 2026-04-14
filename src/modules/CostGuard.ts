import type { CostSnapshot } from "../types/index.js";

export class CostGuard {
  private lowCostOperations = 0;
  private mediumCostOperations = 0;
  private highCostOperations = 0;
  private readonly highCostReasons: string[] = [];
  private readonly maxHighCostOperations = 1;

  recordLowCost(): void {
    this.lowCostOperations += 1;
  }

  recordMediumCost(reason: string): void {
    this.mediumCostOperations += 1;
    void reason;
  }

  assertHighCostAllowed(reason: string): void {
    if (this.highCostOperations >= this.maxHighCostOperations) {
      throw new Error("High-cost operation budget exceeded for this task.");
    }

    this.highCostOperations += 1;
    this.highCostReasons.push(reason);
  }

  snapshot(): CostSnapshot {
    return {
      lowCostOperations: this.lowCostOperations,
      mediumCostOperations: this.mediumCostOperations,
      highCostOperations: this.highCostOperations,
      highCostReasons: [...this.highCostReasons]
    };
  }
}
