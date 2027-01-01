import type { IdentifierResult } from '../types/identifier';

function escapeCsv(value: string): string {
  const safeValue = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replace(/"/g, '""')}"`;
}

export function resultsToCsv(results: IdentifierResult[]): string {
  const rows = [
    [
      'Original input',
      'Normalized identifier',
      'Identifier type',
      'Format valid',
      'Duplicate',
      'Listing status',
      'Industry code',
      'State/ROC code',
      'State/ROC name',
      'Incorporation year',
      'Company category code',
      'Company category',
      'Registration sequence',
      'LLPIN letters',
      'LLPIN sequence',
      'Errors',
    ],
    ...results.map((result) => [
      result.original,
      result.normalized,
      result.kind,
      result.formatValid ? 'Yes' : 'No',
      result.duplicate ? 'Yes' : 'No',
      result.cin?.listingStatus ?? '',
      result.cin?.industryCode ?? '',
      result.cin?.stateCode ?? '',
      result.cin?.stateName ?? '',
      result.cin?.incorporationYear ?? '',
      result.cin?.companyCategoryCo