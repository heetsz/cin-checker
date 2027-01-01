# FileSure CIN & LLPIN Checker

A lightweight browser tool for parsing batches of Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). It checks identifier format; it does not verify MCA registration or company/LLP status.

## What it does

- Accepts multiple identifiers, one per line; preserves duplicates and original input.
- Parses CIN and LLPIN formats independently and explains detected issues.
- Filters results, copies identifiers, and exports all or filtered results to CSV.
- Runs locally in your browser without sending or storing pasted identifiers.

## Run locally

```sh
npm ci
npm run dev
```

Run tests and build the production bundle:

```sh
npm test
npm run build
```

The static production files are written to `dist/`.

## Deploy to GitHub Pages

The `main` branch deploys automatically after the GitHub Pages workflow is enabled for the repository. The workflow runs tests, builds the site, and publishes `dist/` using GitHub Pages Actions. The Vite production base path is configured for this repository at `/cin-checker/`.

After the first successful workflow run, the site is available at [https://heetsz.github.io/cin-checker/](https://heetsz.github.io/cin-checker/). You can also start a deployment from the Actions tab with **Deploy to GitHub Pages** → **Run workflow**.

## How it works

<details>
<summary>Open the application flow diagram</summary>

The diagram is in a scrollable code block; scroll horizontally if your viewer needs it.

```text
 Multiline input
       |
       v
 normalizeInput
       |
       v
 classifyIdentifier
    /         \
   v           v
 CIN parser   LLPIN parser
   |             |
   v             v
 CIN validator  LLPIN validator
    \           /
     v         v
  Typed batch results
          |
          v
 React results: filters, pagination, copy, CSV export
```

</details>

## Validation and privacy

- CINs are parsed as 21-character identifiers. `L` means listed and `U` means unlisted.
- LLPINs accept three ASCII letters, an optional single hyphen, and four ASCII digits.
- The tool checks structure and reports available reference information. State/ROC and company-category mappings are not verified; industry codes are shown as supplied without claiming they are valid codes.
- Format validity does **not** prove that an entity exists, is registered, or is active. No live MCA lookup is performed.
- The application accepts at most 5,000 non-empty lines and 1 MiB of raw input. It rejects over-limit submissions instead of truncating them.
- Pasted identifiers are processed in the browser and are not sent to a server or saved by the app.
- CSV fields are quoted and embedded quotes are doubled. Formula-like cells (optional whitespace followed by `=`, `+`, `-`, or `@`) are prefixed with an apostrophe to reduce spreadsheet formula-injection risk.

## Performance snapshot

<details>
<summary>Open the benchmark chart and measurements</summary>

The chart uses repeated `AAA1234` LLPIN input. It is a visual summary; exact figures follow. Code-block charts scroll horizontally when needed.

```text
Batch processing mean (ms; # scale is relative)
1 row      0.033 | #
100 rows   0.237 | #
1,000      2.16  | #####
5,000     10.56  | #########################

CSV serialization (ms; # scale is relative)
1 row       0.2  | #
100 rows    0.7  | #
1,000       4.9  | ####
5,000      33.8  | #########################
```

| Rows | Batch processing mean | CSV serialization | CSV bytes |
|---:|---:|---:|---:|
| 1 | 0.033 ms | 0.2 ms | 362 |
| 100 | 0.237 ms | 0.7 ms | 8,381 |
| 1,000 | 2.16 ms | 4.9 ms | 81,281 |
| 5,000 | 10.56 ms | 33.8 ms | 405,281 |

Measured in integrated Chromium 150 on Windows with Node.js 26.13.0 and Vite 6.4.6 using `performance.now()`. Engine figures are means of 30 runs for 1/100 rows, 10 for 1,000, and 5 for 5,000; CSV timings cover serialization, not the Blob download. These are local measurements, not production SLOs.

Rendering all 5,000 cards initially took 2,239 ms. Results are now paginated at 25 per page; a 5,000-result first-page React commit measured 84.9 ms. A 5,000-line textarea update measured 112 ms. In a separate download check, the click path measured 60.8 ms and one object URL was created and revoked. Timings vary with browser scheduling and machine load.

</details>

## Test results

The checked-in CSV summarizes the automated test cases and release checks: [test-results.csv](./test-results.csv). The current automated suite uses Vitest and React Testing Library. Manual browser coverage and its limits are noted in that file.
