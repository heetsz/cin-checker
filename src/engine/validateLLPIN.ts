import type { ValidationIssue } from '../types/identifier';

export function validateLLPIN(value: string): ValidationIssue[] {
  const normalized = value.toUpperCase();
  const issues: ValidationIssue[] = [];
  const prefix = normalized.slice(0, 3);
  const hyphenCount = (normalized.match(/-/g) ?? []).length;
  const separatorIsValid = hyphenCount === 0 || (hyphenCount === 1 && normalized[3] === '-');
  const suffix = normalized[3] === '-' ? normalized.slice(4) : normalized.slice(3).replace(/-/g, '');

  if (!/^[A-Z]{3}$/.test(prefix)) {
    issues.push({ kind: 'structure', message: 'LLPIN prefix must contain exactly three ASCII letters.' });
  }
  if (!separatorIsValid) {
    issues.push({ kind: 'structure', message: 'LLPIN may have one hyphen only between the three-letter prefix and four-digit suffix.' });
  }
  if (!/^[0-9]{4}$/.test(suffix)) {
    issues.push({ kind: 'structure', message: 'LLPIN suffix must contain exactly four ASCII digits.' });
  }
  return issues;
}
