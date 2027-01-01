import type { IdentifierKind } from '../types/identifier';

export function classifyIdentifier(value: string): IdentifierKind {
  const upper = value.toUpperCase();
  if (/^[LU]/.test(upper)) return 'CIN';
  if (/^[A-Z]{3}[-A-Z0-9]+$/.test(upper)) return 'LLPIN';
  return 'Unknown';
}