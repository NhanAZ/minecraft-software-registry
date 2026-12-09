export function rotateRepositoryBatch<T>(items: T[], asOf: string, limit: number): T[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || !Number.isFinite(Date.parse(`${asOf}T00:00:00.000Z`))) {
    throw new Error("Batch rotation requires an ISO date.");
  }
  if (!Number.isInteger(limit) || limit <= 0) throw new Error("Batch size must be a positive integer.");
  if (items.length <= limit) return [...items];

  const day = Math.floor(Date.parse(`${asOf}T00:00:00.000Z`) / 86_400_000);
  const start = (day * limit) % items.length;
  return Array.from({ length: limit }, (_, offset) => items[(start + offset) % items.length]);
}
