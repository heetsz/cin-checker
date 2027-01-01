import type { CINDetails } from '../types/identifier';
import { companyCategories } from '../data/companyTypes';
import { stateNames } from '../data/states';

export function parseCIN(value: string): CINDetails | undefined {
  const normalized = value.toUpperCase();
  if (!/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(normalized)) return undefined;

  const stateCode = normalized.slice(6, 8);
  const companyCategoryCode = normalized.slice(12, 15);
  return {
    listingStatus: normalized[0] === 'L' ? 'Listed' : 'Unlisted',
    industryCode: normalized.slice(1, 6),
    stateCode,
    stateName: stateNames[stateCode],
    incorporationYear: normalized.slice(8, 12),
    companyCategoryCode,
    companyCategory: companyCategories[companyCategoryCode],
    registrationSequence: normalized.slice(15, 21),
  };
}
