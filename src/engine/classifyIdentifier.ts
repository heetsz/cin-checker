import type { IdentifierKind } from '../types/identifier';

export function classifyIdentifier(value: string): IdentifierKind {
  const upper = value.toUpperCase();
  const looksLikeLLPIN = upper.length <= 12
    && /^[A-Z]{3}/.test(upper)
    && /^[A-Z0-9-]+$/.test(upper)
    && /[0-9]/.test(upper.slice(3));
  if (looksLikeLLPIN) return 'LLPIN';
  if (/^[LU]/.test(upper)) return 'CIN';
  return 'Unknown';
}
