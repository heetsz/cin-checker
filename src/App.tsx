import { useEffect, useMemo, useRef, useState } from 'react';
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

const sampleCin = 'L17110MH1973PLC019786';
const sampleLlpin = 'AAA-1234';
const mixedSample = `${sampleCin}\n${sampleLlpin}\nNOT-A-CIN`;

function Icon({ name, size = 18 }: { name: 'check' | 'copy' | 'download' | 'file' | 'spark'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  if (name === 'check') return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
  if (name === 'copy') return <svg {...common}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>;
  if (name === 'download') return <svg {...common}><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M5 17v3h14v-3" /></svg>;
  if (name === 'spark') return <svg {...common}><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></svg>;
  return <svg {...common}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></svg>;
}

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
  const [showDownHint, setShowDownHint] = useState(false);
  const [showCheckAbove, setShowCheckAbove] = useState(false);
  const workspaceRef = useRef<HTMLElement>(null);
  const resultsSectionRef = useRef<HTMLElement>(null);
  const resultListRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    const completed = hasChecked && results.length > 0;
    document.title = completed
      ? `${results.length} result${results.length === 1 ? '' : 's'} ready · FileSure`
      : 'FileSure | CIN & LLPIN checker';
    const favicon = document.querySelector<HTMLLinkElement>('link#app-favicon');
    if (favicon) {
      favicon.href = new URL(completed ? 'filesure-ready.svg' : 'filesure.svg', document.baseURI).href;
    }
  }, [hasChecked, results.length]);

  useEffect(() => {
    setShowDownHint(false);
    if (!hasChecked || results.length === 0) return;
    const firstResult = resultListRef.current?.querySelector<HTMLElement>('.result-card');
    if (!firstResult) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    firstResult.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    let hideDownHint: number | undefined;
    const checkForMoreResults = window.setTimeout(() => {
      const hasMoreBelow = document.documentElement.scrollHeight > window.scrollY + window.innerHeight + 80;
      if (!hasMoreBelow) return;
      setShowDownHint(true);
      hideDownHint = window.setTimeout(() => setShowDownHint(false), 1_000);
    }, 250);
    return () => {
      window.clearTimeout(checkForMoreResults);
      if (hideDownHint !== undefined) window.clearTimeout(hideDownHint);
    };
  }, [hasChecked, results]);

  useEffect(() => {
    if (results.length === 0) {
      setShowCheckAbove(false);
      return;
    }
    function updateCheckAbove() {
      const inputBottom = workspaceRef.current?.getBoundingClientRect().bottom ?? 0;
      const resultsRect = resultsSectionRef.current?.getBoundingClientRect();
      setShowCheckAbove(inputBottom < 0 && !!resultsRect && resultsRect.top < window.innerHeight && resultsRect.bottom > 0);
    }
    updateCheckAbove();
    window.addEventListener('scroll', updateCheckAbove, { passive: true });
    window.addEventListener('resize', updateCheckAbove);
    return () => {
      window.removeEventListener('scroll', updateCheckAbove);
      window.removeEventListener('resize', updateCheckAbove);
    };
  }, [results.length]);

  function checkIdentifiers() {
    const batch = processBatch(input);
    setBatchErrors(batch.errors);
    setResults(batch.results);
    setHasChecked(true);
    setFilter('all');
    setPageIndex(0);
    setNotice('');
  }

  function loadExample(value: string) {
    setInput(value);
    setResults([]);
    setBatchErrors([]);
    setHasChecked(false);
    setNotice('');
    setFilter('all');
    setPageIndex(0);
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
        <a className="wordmark" href="./" aria-label="FileSure home">
          <span className="brand-mark" aria-hidden="true"><Icon name="file" size={20} /></span>
          <span>FileSure</span>
        </a>
        <span className="topbar-label">CIN &amp; LLPIN checker</span>
      </header>

      <section className="hero" aria-labelledby="page-title">
        <div className="hero-content">
          <h1 id="page-title">Company identifiers,<br /><span>made simple.</span></h1>
          <p className="intro-copy">Check CINs and LLPINs in one place. Paste a list to see what each identifier contains.</p>

          <section className="workspace" aria-label="Check identifiers" ref={workspaceRef}>
            <div className="input-panel">
              <div className="section-title-row">
                <div>
                  <h2>Add identifiers</h2>
                  <p>Paste one or more, each on a new line.</p>
                </div>
              </div>
              <label className="visually-hidden" htmlFor="identifier-input">Identifiers, one per line</label>
              <textarea
                id="identifier-input"
                value={input}
                onChange={(event) => { setInput(event.target.value); setResults([]); setHasChecked(false); setBatchErrors([]); setNotice(''); setFilter('all'); setPageIndex(0); }}
                placeholder={'Paste CINs or LLPINs here\nL17110MH1973PLC019786\nAAA-1234'}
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
                <div className="sample-links" aria-label="Example identifiers">
                  <span>Try</span>
                  <button type="button" onClick={() => loadExample(sampleCin)}>Example CIN</button>
                  <button type="button" onClick={() => loadExample(sampleLlpin)}>Example LLPIN</button>
                  <button type="button" onClick={() => loadExample(mixedSample)}>Mixed list</button>
                </div>
                <span id="input-count" className={overLimit ? 'counter error-text' : 'counter'}>{nonEmptyLines.toLocaleString()} / {MAX_LINES.toLocaleString()} lines</span>
              </div>
              <span id="input-guidance" className="visually-hidden">Up to {MAX_LINES.toLocaleString()} non-empty lines and 1 MB maximum.</span>
              {overLimit && <p className="inline-error" role="alert">Input is over the limit. Nothing will be truncated; reduce the input to check it.</p>}
              <div className="input-actions">
                <button type="button" className="primary-button" onClick={checkIdentifiers} disabled={!input.trim() || overLimit}><Icon name="check" /> Check identifiers</button>
                {hasChecked && <button type="button" className="text-button" onClick={clear}>Clear</button>}
              </div>
              {batchErrors.map((error) => <p className="inline-error" role="alert" key={error}>{error}</p>)}
            </div>
          </section>
        </div>
      </section>

      {notice && <p className="notice" role="status"><span aria-hidden="true">✓</span> {notice}</p>}

      {results.length > 0 && (
        <section className="results-section" aria-labelledby="results-title" ref={resultsSectionRef}>
          <div className="results-heading">
            <div>
              <h2 id="results-title"><span className="step-number step-number-done"><Icon name="check" size={15} /></span> Your results <span className="count-chip">{results.length}</span></h2>
              <p className="results-summary" role="status">{validCount} valid format · {results.length - validCount} invalid · {duplicateCount} duplicates. Showing {filteredResults.length ? pageIndex * PAGE_SIZE + 1 : 0}–{Math.min((pageIndex + 1) * PAGE_SIZE, filteredResults.length)} of {filteredResults.length} filtered ({results.length} total).</p>
            </div>
            <div className="result-actions" aria-label="Result actions">
              <button type="button" className="secondary-button" onClick={() => copy(results.map((result) => result.normalized).join('\n'), 'All identifiers copied.')}><Icon name="copy" size={16} /> Copy IDs</button>
              <button type="button" className="secondary-button" onClick={() => copy(resultsToCsv(results), 'Results copied as CSV.')}><Icon name="copy" size={16} /> Copy results</button>
              <button type="button" className="primary-button export-button" onClick={() => exportCsv(filteredResults, filter !== 'all')}><Icon name="download" size={17} /> {filter === 'all' ? 'Download CSV' : 'Download filtered CSV'}</button>
              <button type="button" className="text-button clear-results" onClick={clear}>Clear results</button>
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
          <div className="result-list" ref={resultListRef}>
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
        </section>
      )}
      {showCheckAbove && (
        <button
          className="check-above-button"
          type="button"
          onClick={() => {
            const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            workspaceRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          }}
        >
          <span aria-hidden="true">↑</span> Check above
        </button>
      )}
      {showDownHint && (
        <button
          className="down-hint"
          type="button"
          aria-label="Scroll down to see more results"
          onClick={() => {
            const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            window.scrollBy({ top: window.innerHeight * 0.72, behavior: reduceMotion ? 'auto' : 'smooth' });
            setShowDownHint(false);
          }}
        >
          <span aria-hidden="true">↓</span>
        </button>
      )}
    </main>
  );
}
