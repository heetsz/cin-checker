import { useMemo, useState } from 'react';
import { processBatch } from './engine/batchProcessor';
import { MAX_INPUT_BYTES, MAX_LINES } from './engine/normalizeInput';
import { resultsToCsv } from './utils/csvExport';
import type { IdentifierResult } from './types/identifier';

type Filter = 'all' | 'valid' | 'invalid' | 'CIN' | 'LLPIN' | 'Unknown';
const PAGE_SIZE = 25;

const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'valid', label: 'Valid format' },
  { key: 'invalid', label: 'Invalid format' },
  { key: 'CIN', label: 'CIN' },
  { key: 'LLPIN', label: 'LLPIN' },
  { key: 'Unknown', label: 'Unknown' },
];

const sample = 'L17110MH1973PLC019786\nAAA-1234\nAAA1234\nNOT-A-CIN';

function resultStatus(result: IdentifierResult): string {
  if (result.kind === 'Unknown' || result.issues.some((issue) => issue.kind === 'structure')) return 'Invalid format';
  if (result.issues.some((issue) => issue.kind === 'reference')) return 'Format valid · codes unverified';
  return 'Format valid';
}

async function copyText(text: string): Promise<void> {
  if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable in this browser.');
  await navigator.clipboard.writeText(text);
}

function ResultCard({ result, onCopy }: { result: IdentifierResult; onCopy: (value: string) => void }) {
  const isStructurallyValid = result.kind !== 'Unknown' && !result.issues.some((issue) => issue.kind === 'structure');
  return (
    <article className="result-card">
      <div className="result-heading">
        <div className="result-identifier">
          <span className={`status-mark ${isStructurallyValid ? 'good' : 'bad'}`} aria-hidden="true" />
          <code>{result.original}</code>
          {result.duplicate && <span className="badge">Duplicate</span>}
        </div>
        <div className="result-meta">
          <span className="type-tag">{result.kind}</span>
          <span className={isStructurallyValid ? 'status-text good-text' : 'status-text bad-text'}>{resultStatus(result)}</span>
          <button className="small-button" type="button" onClick={() => onCopy(result.original)} aria-label={`Copy ${result.original}`}>Copy</button>
        </div>
      </div>

      {result.cin && (
        <dl className="detail-grid">
          <div><dt>Listing status</dt><dd>{result.cin.listingStatus}</dd></div>
          <div><dt>Industry code</dt><dd>{result.cin.industryCode}</dd></div>
          <div><dt>State / ROC</dt><dd>{result.cin.stateName ?? `Unverified mapping · ${result.cin.stateCode}`}</dd></div>
          <div><dt>Incorporation year</dt><dd>{result.cin.incorporationYear}</dd></div>
          <div><dt>Company category</dt><dd>{result.cin.companyCategory ?? `Unverified mapping · ${result.cin.companyCategoryCode}`}</dd></div>
          <div><dt>Registration sequence</dt><dd>{result.cin.registrationSequence}</dd></div>
        </dl>
      )}
      {result.llpin && (
        <dl className="detail-grid llpin-detail">
          <div><dt>Alphabetic segment</dt><dd>{result.llpin.letters}</dd></div>
          <div><dt>Numeric segment</dt><dd>{result.llpin.sequence}</dd></div>
        </dl>
      )}
      {result.issues.length > 0 && (
        <ul className="issue-list">
          {result.issues.map((issue, index) => <li className={issue.kind === 'reference' ? 'reference-issue' : ''} key={`${issue.kind}-${index}`}>{issue.message}</li>)}
        </ul>
      )}
    </article>
  );
}

export default function App() {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<IdentifierResult[]>([]);
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [pageIndex, setPageIndex] = useState(0);
  const [notice, setNotice] = useState('');
  const [hasChecked, setHasChecked] = useState(false);
  const inputBytes = new TextEncoder().encode(input).byteLength;
  const nonEmptyLines = input.split(/\r\n|\n|\r/).filter((line) => line.trim().length > 0).length;
  const overLimit = inputBytes > MAX_INPUT_BYTES || nonEmptyLines > MAX_LINES;

  const filteredResults = useMemo(() => results.filter((result) => {
    if (filter === 'all') return true;
    if (filter === 'valid') return result.formatValid;
    if (filter === 'invalid') return result.kind === 'Unknown' || result.issues.some((issue) => issue.kind === 'structure');
    return result.kind === filter;
  }), [filter, results]);
  const visibleResults = filteredResults.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE);
  const pageCount = Math.ceil(filteredResults.length / PAGE_SIZE);
  const validCount = results.filter((result) => result.formatValid).length;
  const duplicateCount = results.filter((result) => result.duplicate).length;

  function checkIdentifiers() {
    const batch = processBatch(input);
    setBatchErrors(batch.errors);
    setResults(batch.results);
    setHasChecked(true);
    setFilter('all');
    setPageIndex(0);
    setNotice('');
  }

  async function copy(value: string, success: string) {
    try {
      await copyText(value);
      setNotice(success);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not copy to clipboard.');
    }
  }

  function exportCsv(rows: IdentifierResult[], filtered: boolean) {
    let url: string | undefined;
    let link: HTMLAnchorElement | undefined;
    try {
      const csv = `\uFEFF${resultsToCsv(rows)}`;
      url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      link = document.createElement('a');
      link.href = url;
      link.download = filtered ? 'filesure-identifier-results-filtered.csv' : 'filesure-identifier-results.csv';
      document.body.append(link);
      link.click();
      setNotice(filtered ? 'Filtered CSV export started.' : 'CSV export started.');
    } catch (error) {
      setNotice(error instanceof Error ? `Could not export CSV: ${error.message}` : 'Could not export CSV.');
    } finally {
      link?.remove();
      if (url) {
        const urlToRevoke = url;
        window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1_000);
      }
    }
  }

  function clear() {
    setInput('');
    setResults([]);
    setBatchErrors([]);
    setHasChecked(false);
    setNotice('');
    setFilter('all');
    setPageIndex(0);
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="wordmark" href="#" aria-label="FileSure home">FileSure</a>
        <span className="topbar-label">Identifier tools</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">INDIA · FORMAT CHECKER</p>
        <h1 id="page-title">CIN &amp; LLPIN checker</h1>
        <p className="intro-copy">Check identifier structure and understand its parts. Your identifiers are processed in this browser and are not sent to a server.</p>
        <p className="disclaimer">This tool checks identifier format and parses available components. It does not confirm current MCA registration or company/LLP status.</p>
      </section>

      <section className="workspace" aria-label="Check identifiers">
        <div className="input-panel">
          <div className="section-title-row">
            <div>
              <h2>Enter identifiers</h2>
              <p>One per line. Mixed CINs and LLPINs are fine.</p>
            </div>
            <button type="button" className="text-button" onClick={() => { setInput(sample); setResults([]); setBatchErrors([]); setHasChecked(false); setNotice(''); setFilter('all'); setPageIndex(0); }}>Load sample</button>
          </div>
          <label className="visually-hidden" htmlFor="identifier-input">Identifiers, one per line</label>
          <textarea
            id="identifier-input"
            value={input}
            onChange={(event) => { setInput(event.target.value); setResults([]); setHasChecked(false); setBatchErrors([]); setNotice(''); setFilter('all'); setPageIndex(0); }}
            placeholder={'L17110MH1973PLC019786\nAAA-1234'}
            spellCheck={false}
            autoCapitalize="characters"
            aria-describedby="input-guidance input-count"
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                checkIdentifiers();
              }
            }}
          />
          <div className="input-footer">
            <span id="input-guidance">Up to {MAX_LINES.toLocaleString()} non-empty lines · 1 MB maximum</span>
            <span id="input-count" className={overLimit ? 'counter error-text' : ''}>{nonEmptyLines.toLocaleString()} lines · {inputBytes.toLocaleString()} bytes</span>
          </div>
          {overLimit && <p className="inline-error" role="alert">Input is over the limit. Nothing will be truncated; reduce the input to check it.</p>}
          <div className="input-actions">
            <button type="button" className="primary-button" onClick={checkIdentifiers} disabled={!input.trim() || overLimit}>Check identifiers</button>
            {hasChecked && <button type="button" className="text-button" onClick={clear}>Clear results</button>}
          </div>
          {batchErrors.map((error) => <p className="inline-error" role="alert" key={error}>{error}</p>)}
        </div>
      </section>

      {notice && <p className="notice" role="status">{notice}</p>}

      {results.length > 0 && (
        <section className="results-section" aria-labelledby="results-title">
          <div className="results-heading">
            <div>
              <p className="eyebrow">CHECK COMPLETE</p>
              <h2 id="results-title">Results <span className="count-chip">{results.length}</span></h2>
              <p className="results-summary" role="status">{validCount} valid format · {results.length - validCount} invalid · {duplicateCount} duplicates. Showing {filteredResults.length ? pageIndex * PAGE_SIZE + 1 : 0}–{Math.min((pageIndex + 1) * PAGE_SIZE, filteredResults.length)} of {filteredResults.length} filtered ({results.length} total).</p>
            </div>
            <div className="result-actions">
              <button type="button" className="secondary-button" onClick={() => copy(results.map((result) => result.normalized).join('\n'), 'All identifiers copied.')}>Copy all identifiers</button>
              <button type="button" className="secondary-button" onClick={() => copy(resultsToCsv(results), 'Results copied as CSV.')}>Copy results</button>
              <button type="button" className="secondary-button" onClick={() => exportCsv(results, false)}>Export CSV</button>
              <button type="button" className="secondary-button" onClick={() => exportCsv(filteredResults, true)}>Export filtered CSV</button>
              <button type="button" className="text-button" onClick={clear}>Clear results</button>
            </div>
          </div>
          <div className="filter-list" role="group" aria-label="Filter results">
            {filters.map(({ key, label }) => (
              <button
                type="button"
                className={`filter-button ${filter === key ? 'selected' : ''}`}
                aria-pressed={filter === key}
                key={key}
                onClick={() => { setFilter(key); setPageIndex(0); }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="result-list">
            {filteredResults.length
              ? visibleResults.map((result, index) => <ResultCard key={`${pageIndex * PAGE_SIZE + index}-${result.normalized}`} result={result} onCopy={(value) => void copy(value, 'Identifier copied.')} />)
              : <p className="empty-filter">No results match this filter.</p>}
          </div>
          {pageCount > 1 && (
            <nav className="pagination" aria-label="Result pages">
              <span>Page {pageIndex + 1} of {pageCount}</span>
              <div>
                <button type="button" className="secondary-button" disabled={pageIndex === 0} onClick={() => setPageIndex((current) => current - 1)}>Previous</button>
                <button type="button" className="secondary-button" disabled={pageIndex + 1 >= pageCount} onClick={() => setPageIndex((current) => current + 1)}>Next</button>
              </div>
            </nav>
          )}
          <p className="mapping-note">CIN state/ROC and company-category labels are shown only when supported by a verified reference table. Those tables are not currently bundled, so these codes are shown as unmapped—not structurally invalid. Industry codes are displayed as supplied and are not looked up.</p>
        </section>
      )}

      <footer className="page-footer">
        <p>Private by design. Nothing is sent to a server or saved between visits.</p>
        <a href="https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html" target="_blank" rel="noreferrer">MCA Master Data Services <span aria-hidden="true">↗</span></a>
      </footer>
    </main>
  );
}
