import type { ValidationIssue } from '../types/identifier';
import { companyCategories } from '../data/companyTypes';
import { stateNames } from '../data/states';

export function validateCIN(value: string): ValidationIssue[] {
  const normalized = value.toUpperCase();
  const issues: ValidationIssue[] = [];
  if (normalized.length !== 21) {
    issues.push({ kind: 'structure', message: `CIN must be 21 ASCII characters; received ${normalized.length}.` });
  }
  const segments = [
    { value: normalized.slice(0, 1), pattern: /^[LU]$/, label: 'First character must be L (listed) or U (unlisted).' },
    { value: normalized.slice(1, 6), pattern: /^[0-9]{5}$/, label: 'Industry/activity segment must contain five digits.' },
    { value: normalized.slice(6, 8), pattern: /^[A-Z]{2}$/, label: 'State/ROC segment must contain two ASCII letters.' },
    { value: normalized.slice(8, 12), pattern: /^[0-9]{4}$/, label: 'Incorporation year segment must contain four digits.' },
    { value: normalized.slice(12, 15), pattern: /^[A-Z]{3}$/, label: 'Company category segment must contain three ASCII letters.' },
    { value: normalized.slice(15, 21), pattern: /^[0-9]{6}$/, label: 'Registration sequence must contain six digits.' },
  ];
  for (const segment of segments) {
    if (!segment.pattern.test(segment.value)) {
      issues.push({ kind: 'structure', message: segment.label });
    }
  }

  const stateCode = segments[2].value;
  const categoryCode = segments[4].value;
  if (/^[A-Z]{2}$/.test(stateCode) && !stateNames[stateCode]) {
    issues.push({ kind: 'reference', message: `State/ROC code "${stateCode}" is not in the verified reference table.` });
  }
  if (/^[A-Z]{3}$/.test(categoryCode) && !companyCategories[categoryCode]) {
    issues.push({ kind: 'reference', message: `Company category code "${categoryCode}" is not in the verified reference table.` });
  }
  return issues;
}
