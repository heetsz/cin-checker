export const MAX_LINES = 5_000;
export const MAX_INPUT_BYTES = 1_048_576;

export interface NormalizedInput {
  lines: string[];
  nonEmptyCount: number;
  byteLength: number;
  errors: string[];
}

export function normalizeInput(raw: string): NormalizedInput {
  const byteLength = new TextEncoder().encode(raw).byteLength;
  const lines = raw
    .split(/\r\n|\n|\r/)
    .filter((line) => line.trim().length > 0);
  const errors: string[] = [];

  if (byteLength > MAX_INPUT_BYTES) {
    errors.push(`Input exceeds the 1 MB limit (${MAX_INPUT_BYTES.toLocaleString()} bytes).`);
  }
  if (lines.length > MAX_LINES) {
    errors.push(`Input has ${lines.length.toLocaleString()} non-empty lines; the limit is ${MAX_LINES.toLocaleString()}.`);
  }

  return { lines, nonEmptyCount: lines.length, byteLength, errors };
}
