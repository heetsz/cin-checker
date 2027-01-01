import { classifyIdentifier } from './classifyIdentifier';
import { normalizeInput } from './normalizeInput';
import { parseCIN } from './parseCIN';
import { parseLLPIN } from './parseLLPIN';
import { validateCIN } from './validateCIN';
import { validateLLPIN } from './validateLLPIN';
import type { IdentifierResult } from '../types/identifier';

export interface BatchResult {
  results: IdentifierResult[];
  errors: string[];
}

export function processBatch(raw: string): BatchResult {
  const input = normalizeInput(raw);
  if (input.errors.length) return { results: [], errors: input.errors };

  const seen = new Set<string>();
  const results = input.lines.map((original): IdentifierResult => {
    const normalized = original.trim().toUpperCase();
    const kind = classifyIdentifier(normalized);
    const duplicateKey = kind === 'LLPIN' && /^[A-Z]{3}-?[0-9]{4}$/.test(normalized)
      ? normalized.replace('-', '')
      : normalized;
    const duplicate = seen.has(duplicateKey);
    seen.add(duplicateKey);

    if (kind === 'CIN') {
      const issues = validateCIN(normalized);
      return { original, normalized, kind, formatValid: !issues.some((issue) => issue.kind === 'structure'), duplicate, issues, cin: parseCIN(normalized) };
    }
    if (kind === 'LLPIN') {
      const issues = validateLLPIN(normalized);
      return { original, normalized, kind, formatValid: issues.length === 0, duplicate, issues, llpin: parseLLPIN(normalized) };
    }
    return {
      original,
      normalized,
      kind,
      formatValid: false,
      duplicate,
      issues: [{ kind: 'structure', message: 'Input does not match the supported CIN or LLPIN structure.' }],
    };
  });

  return { results, errors: [] };
}
