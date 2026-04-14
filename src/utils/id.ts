import crypto from "node:crypto";

export function createTaskId(): string {
  return `task-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
}
