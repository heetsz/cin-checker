import { describe, expect, it } from 'vitest';
import { processBatch } from './batchProcessor';
import { normalizeInput, MAX_INPUT_BYTES, MAX_LINES } from './normalizeInput';
import { parseLLPIN } from './parseLLPIN';
import { resultsToCsv } from '../utils/csvExport';

describe('input normalization', () => {
  it('handles CRLF, LF, blanks, trimming, and reports original non-empty count', () => {
    const lines = normalizeInput('  aaa-1234 \r\n\r\nBBB1234\n').lines;
    expect(lines).toEqual(['  aaa-1234 ', 'BBB1234']);
    expect(processBatch('  aaa-1234 \r\n\r\nBBB1234\n').results.map((result) => result.original)).toEqual(lines);
    expect(processBatch('  aaa-1234 \r\n\r\nAAA1234\n').results[1].duplicate).toBe(true);
  });

  it('rejects line and byte limit overflow without truncation', () => {
    expect(normalizeInput(Array(MAX_LINES + 2).join('x\n')).errors[0]).toContain('non-empty lines');
    expect(normalizeInput('x'.repeat(MAX_INPUT_BYTES + 1)).errors[0]).toContain('1 MB');
    expect(processBatch(Array(MAX_LINES + 2).join('x\n')).results).toEqual([]);
  });
});

describe('identifier processing', () => {
  it('parses both LLPIN forms, preserving duplicates and original values', () => {
    const batch = processBatch('aaa-1234\nAAA1234');
    expect(parseLLPIN('AAA-1234')).toEqual({ letters: 'AAA', sequence: '1234' });
    expect(batch.results.map((result) => result.formatValid)).toEqual([true, true]);
    expect(batch.results[1].duplicate).toBe(true);
    expect(batch.results[0].original).toBe('aaa-1234');
    expect(batch.results[0].cin).toBeUndefined();
  });

  it('classifies LLPINs beginning with L or U and leaves unrelated text unknown', () => {
    expect(processBatch('LLP1234\nUUU-1234\nNOT-A-CIN').results.map((result) => result.kind))
      .toEqual(['LLPIN', 'LLPIN', 'Unknown']);
  });

  it('rejects non-ASCII lookalikes and malformed separators', () => {
    const { results } = processBatch('ＡAA-1234\nAAA--1234');
    expect(results.map((result) => result.kind)).toEqual(['Unknown', 'LLPIN']);
    expect(results.every((result) => !result.formatValid)).toBe(true);
    expect(results[1].issues[0].kind).toBe('structure');
    expect(results[1].issues.some((issue) => issue.message.includes('hyphen'))).toBe(true);
  });

  it('maps Maharashtra and a verified public-company code', () => {
    const result = processBatch('L17110MH1973PLC019786').results[0];
    expect(result.kind).toBe('CIN');
    expect(result.cin?.listingStatus).toBe('Listed');
    expect(result.cin?.stateName).toBe('Maharashtra');
    expect(result.cin?.companyCategory).toBe('Public company limited by shares');
    expect(result.formatValid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it('labels company-type codes corroborated by government records', () => {
    const codes = ['GOI', 'NPL', 'OPC', 'PLC', 'PTC', 'SGC'];
    const results = processBatch(codes.map((code) => `U17110MH1973${code}019786`).join('\n')).results;

    expect(results.map((result) => result.cin?.companyCategory)).toEqual([
      'Union Government company',
      'Section 8 non-profit company',
      'One Person Company',
      'Public company limited by shares',
      'Private company',
      'State Government company',
    ]);
    expect(results.every((result) => result.issues.length === 0)).toBe(true);
  });

  it('reports several CIN segment errors without calling unknown references format errors', () => {
    const result = processBatch('U17A10MH19X3PLX01978A').results[0];
    expect(result.formatValid).toBe(false);
    expect(result.issues.filter((issue) => issue.kind === 'structure')).toHaveLength(3);
    expect(result.issues.filter((issue) => issue.kind === 'reference')).toHaveLength(1);
  });

  it('identifies and reports malformed LLPIN parts separately', () => {
    const result = processBatch('AAA--1234').results[0];
    expect(result.kind).toBe('LLPIN');
    expect(result.formatValid).toBe(false);
    expect(result.issues.map((issue) => issue.message)).toEqual([
      'LLPIN may have one hyphen only between the three-letter prefix and four-digit suffix.',
      'LLPIN suffix must contain exactly four ASCII digits.',
    ]);
  });
});

describe('CSV export', () => {
  it('escapes quotes and neutralizes spreadsheet formulas from pasted input', () => {
    const result = processBatch('=1+1,"x"').results[0];
    const csv = resultsToCsv([result]);
    expect(csv).toContain(`"'=1+1,""x"""`);
    expect(csv.split('\r\n')).toHaveLength(2);
  });

  it('quotes comma, quote, and newline content and keeps columns in stable order', () => {
    const csv = resultsToCsv([{
      original: 'first,"quoted"\nsecond',
      normalized: 'FIRST,"QUOTED"\nSECOND',
      kind: 'Unknown',
      formatValid: false,
      duplicate: false,
      issues: [],
    }]);
    expect(csv.split('\r\n')[0]).toBe('"Original input","Normalized identifier","Identifier type","Format valid","Duplicate","Listing status","Industry code","State/ROC code","State/ROC name","Incorporation year","Company category code","Company category","Registration sequence","LLPIN letters","LLPIN sequence","Errors"');
    expect(csv).toContain('"first,""quoted""\nsecond"');
  });
});
