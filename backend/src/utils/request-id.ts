import { randomUUID } from 'node:crypto';

export function createRequestId(existing?: string): string {
  if (existing && existing.trim().length > 0) {
    return existing.trim().slice(0, 128);
  }
  return randomUUID();
}
