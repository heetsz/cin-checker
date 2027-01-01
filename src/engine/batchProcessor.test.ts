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

  it('rejects non-ASCII lookalikes and malformed separators', () => {
    const { results } = processBatch('ＡAA-1234\nAAA--1234');
    expect(results.map((result) => result.kind)).toEqual(['Unknown', 'LLPIN']);
    expect(results.every((result) => !result.formatValid)).toBe(true);
    expect(results[1].issues[0].kind).toBe('structure');
    expect(results[1].issues.some((issue) => issue.message.includes('hyphen'))).toBe(true);
  });

  it('returns all independently detectable CIN reference errors', () => {
    const result = processBatch('L17110MH1973PLC019786').results[0];
    expect(result.kind).toBe('CIN');
    expect(result.cin?.listingStatus).toBe('Listed');
    expect(result.formatValid).toBe(true);
    expect(result.issues.map((issue) => issue.kind)).toEqual(['reference', 'reference']);
  });
});

describe('CSV export', () => {
  it('escapes quotes and neutralizes spreadsheet formulas from pasted input', () => {
    const result = processBatch('=1+1,"x"').results[0];
    const csv = resultsToCsv([resul