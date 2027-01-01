# FileSure · CIN & LLPIN Checker

> **Bulk format checks for Indian company and LLP identifiers.** Paste a list, inspect the parts of each identifier, then copy or export the results.

<p align="center">
  <a href="https://heetsz.github.io/cin-checker/"><strong>▶ Open FileSure</strong></a>
  &nbsp; · &nbsp; React 19 &nbsp; · &nbsp; TypeScript &nbsp; · &nbsp; Vite
</p>

FileSure is a small, client-side web app for parsing batches of **Corporate Identification Numbers (CINs)** and **Limited Liability Partnership Identification Numbers (LLPINs)**. It explains each identifier's structure and reports formatting issues. It does **not** contact the Ministry of Corporate Affairs (MCA), verify registration, or report whether an entity is active.

> The live URL above is the current GitHub Pages address configured for this repository. Replace it if the project is published somewhere else.

## At a glance

| Paste | Review | Take away |
| --- | --- | --- |
| Mixed CINs and LLPINs, one per line | Parsed fields, format status, duplicates, and issues | Copy identifiers or results; download all or filtered CSV |

### What the app does

- Accepts mixed, multiline batches and keeps each non-empty input row, including duplicates.
- Normalizes identifiers for parsing while retaining the original input for display and export.
- Parses CIN segments and LLPIN letter/number segments; reports structural and reference mapping issues separately.
- Filters by validity and identifier type, and paginates results (25 per page).
- Copies one identifier, all normalized identifiers, or result data; exports all or filtered results as CSV.
- Processes pasted data in the browser. The app has no backend and does not save input between visits.
- Rejects input above **5,000 non-empty lines** or **1 MiB** instead of silently truncating it.

## System flow

<details>
<summary><strong>Expand the system diagram</strong> (the diagram can be scrolled when it exceeds the available width)</summary>

```mermaid
flowchart LR
    A["User pastes CINs / LLPINs"] --> B["Input Normalizer"]
    B --> C["Line Splitter"]
    C --> D["Identifier Classifier"]
    D --> E{"Identifier type"}
    E -->|CIN| F["CIN Parser"]
    E -->|LLPIN| G["LLPIN Parser"]
    E -->|Unknown| H["Format Error"]
    F --> I["Reference Dictionaries (currently empty)"]
    G --> J["LLPIN Rules"]
    I --> K["Validation Result"]
    J --> K
    H --> K
    K --> L["Batch Aggregator"]
    L --> M["Results Table"]
    M --> N["CSV / Copy Export"]
```

</details>

### Identifier rules covered

| Type | Accepted structure | Parsed details |
| --- | --- | --- |
| CIN | 21 ASCII characters: `L` or `U`, 5 digits, 2 letters, 4 digits, 3 letters, 6 digits | Listing status, industry segment, state/ROC code, incorporation year, category code, registration sequence |
| LLPIN | 3 ASCII letters, optional single hyphen, 4 ASCII digits (for example `AAA1234` or `AAA-1234`) | Letter prefix and numeric sequence |

Parsing a CIN's state/ROC or company category code does not establish that its mapping is verified. Unmapped codes are reported as reference issues; they do not by themselves make a structurally well-formed CIN invalid. Industry codes are displayed as supplied and are not looked up. A structurally valid format does not prove the identifier was issued or belongs to an active entity.

The state/ROC and company category dictionaries in `src/data/` are currently empty because no mapping table has been verified for inclusion. As a result, those parsed codes are shown as unmapped.

## Try it locally

### Requirements

- Node.js and npm (use a current LTS release)
- A modern browser for the app

### Install and run

```bash
npm ci
npm run dev
```

Vite prints the local development URL in the terminal. Paste one identifier per line, or use **Load sample** to see an example batch. Press **Ctrl+Enter** (or **⌘+Enter** on macOS) in the input to run a check.

### Build and test

```bash
npm test
npm run build
```

`npm test` runs the Vitest suite. `npm run build` runs the TypeScript project build and creates the static production site in `dist/`.

## Project layout

```text
src/
├── App.tsx                 UI, filters, pagination, copy, and CSV download
├── engine/
│   ├── normalizeInput.ts   Line splitting and batch size limits
│   │                       (normalization is performed per identifier in batchProcessor)
│   ├── classifyIdentifier.ts
│   ├── parseCIN.ts         CIN parsing
│   ├── validateCIN.ts      CIN structural and reference checks
│   ├── parseLLPIN.ts       LLPIN parsing
│   ├── validateLLPIN.ts    LLPIN structural checks
│   └── batchProcessor.ts   Orchestration and duplicate detection
├── data/                   State/ROC and company category dictionaries
├── types/                  Shared result and issue types
├── utils/csvExport.ts      CSV escaping and spreadsheet formula mitigation
└── *.test.ts(x)            Vitest and React Testing Library coverage
```

## Developer notes

- **No server required:** the app is a static React/Vite site. Identifier processing stays in the browser.
- **Input limits:** `src/engine/normalizeInput.ts` sets the 5,000 non-empty line and 1 MiB raw-input limits.
- **CSV safety:** values are quoted, quotes are escaped, and cells beginning with optional whitespace followed by `=`, `+`, `-`, or `@` get a leading apostrophe to reduce spreadsheet formula injection risk.
- **Production path:** Vite uses `/cin-checker/` as the production base path for GitHub Pages; development uses `/`.
- **Deployment:** `.github/workflows/deploy-pages.yml` builds and deploys the site through GitHub Actions. Configure the repository's Pages source for GitHub Actions if enabling Pages for a fork.

## Privacy and scope

Pasted identifiers are processed locally and are not sent to an API or saved by FileSure. Browser clipboard and download behavior still depends on browser permissions and settings. For an authoritative registration or status check, use [MCA Master Data Services](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html).

## Further reference

- [Automated test and release check summary](./test-results.csv)
- [GitHub Pages deployment workflow](./.github/workflows/deploy-pages.yml)
