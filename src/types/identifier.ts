export type IdentifierKind = 'CIN' | 'LLPIN' | 'Unknown';

export type ErrorKind = 'structure' | 'reference' | 'input';

export interface ValidationIssue {
  kind: ErrorKind;
  message: string;
}

export interface CINDetails {
  listingStatus: 'Listed' | 'Unlisted';
  industryCode: string;
  stateCode: string;
  stateName?: string;
  incorporationYear: string;
  companyCategoryCode: string;
  companyCategory?: string;
  registrationSequence: string;
}

export interface LLPINDetails {
  letters: string;
  sequence: string;
}

export interface IdentifierResult {
  original: string;
  normalized: string;
  kind: IdentifierKind;
  formatValid: boolean;
  duplicate: boolean;
  issues: ValidationIssue[];
  cin?: CINDetails;
  llpin?: LLPINDetails;
}
