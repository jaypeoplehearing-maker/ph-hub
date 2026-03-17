import { parse } from "csv-parse";
import { Readable } from "stream";

/**
 * Streams a CSV buffer in batches, calling onBatch for each batch.
 * Returns total row count.
 */
export async function parseCsvBuffer<T>(
  buffer: Buffer,
  transformer: (record: Record<string, string>) => T | null,
  onBatch: (batch: T[]) => Promise<void>,
  batchSize = 1000
): Promise<number> {
  const parser = Readable.from(buffer).pipe(
    parse({
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    })
  );

  let batch: T[] = [];
  let total = 0;

  for await (const record of parser) {
    const transformed = transformer(record as Record<string, string>);
    if (transformed === null) continue;
    batch.push(transformed);
    total++;

    if (batch.length >= batchSize) {
      await onBatch(batch);
      batch = [];
    }
  }

  if (batch.length > 0) await onBatch(batch);
  return total;
}

/** Parse boolean-like values from CSV strings safely */
export function parseBool(val: string | undefined): boolean {
  return ["1", "true", "yes", "True", "Yes", "TRUE", "YES"].includes(val ?? "");
}

/** Parse a date string — returns null if empty/invalid */
export function parseDate(val: string | undefined): Date | null {
  if (!val || val.trim() === "") return null;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

/** Parse a decimal — returns null if empty/invalid */
export function parseDecimal(val: string | undefined): number | null {
  if (!val || val.trim() === "") return null;
  const n = parseFloat(val.replace(/,/g, ""));
  return isNaN(n) ? null : n;
}

/** Parse an integer — returns null if empty/invalid */
export function parseInt2(val: string | undefined): number | null {
  if (!val || val.trim() === "") return null;
  const n = parseInt(val, 10);
  return isNaN(n) ? null : n;
}
