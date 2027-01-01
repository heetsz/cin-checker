import type { ValidationIssue } from '../types/identifier';

export function validateLLPIN(value: string): ValidationIssue[] {
  const normalized = value.toUpperCase();
  const issues: ValidationIssue[] = [];
  const prefix = normalized.slice(0, 3);
  const hyphenCount = (normalized.match(/-/g) ?? []).length;
  const separatorIsValid = hyphenCoun