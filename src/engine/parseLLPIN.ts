import type { LLPINDetails } from '../types/identifier';

export function parseLLPIN(value: string): LLPINDetails | undefined {
  const normalized = value.toUpperCase();
  const match = /^([A-Z]{3})-?([0-9]{4})$/.exec(normalized);
  if (!match) return undefined;
  return { letters: match[1], sequence: match[2] };
}
