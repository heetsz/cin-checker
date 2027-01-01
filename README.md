# 🏢 FileSure — CIN & LLPIN Checker

<p align="center">
  <strong>Check the format of Indian CIN and LLPIN identifiers in your browser.</strong><br />
  Paste a batch, review parsed fields and issues, then copy or export the results.
</p>

<p align="center">
  <a href="https://heetsz.github.io/cin-checker/">🌐 Open the app</a>
  &nbsp; · &nbsp; React &nbsp; · &nbsp; TypeScript &nbsp; · &nbsp; Vite
</p>

> ⚠️ FileSure checks identifier format. It does not look up MCA records or confirm that a company or LLP is registered or active.

## 📚 Contents

- [✨ Features](#-features)
- [🧭 System architecture](#-system-architecture)
- [🔎 What gets checked](#-what-gets-checked)
- [🚀 Run locally](#-run-locally)
- [🧪 Tests and production build](#-tests-and-production-build)
- [🗂️ Project structure](#️-project-structure)
- [🔒 Privacy and limits](#-privacy-and-limits)
- [🚢 Deployment](#-deployment)

## ✨ Features

- Paste CINs and LLPINs together, one per line.
- See parsed identifier parts and format issues.
- Filter results by type or format status.
- Copy an identifier, all normalized identifiers, or result data.
- Export all results or the current filtered results as CSV.
- Review duplicates; `AAA1234` and `AAA-1234` count as the same LLPIN.

## 🧭 System architecture

<details>
<summary><strong>Show / hide architecture diagram</strong></summary>

The preview follows the flow you provided. **Select the diagram to open the full-size SVG**; the browser view can be scrolled and zoomed with the browser zoom controls.

<p align="center">
  <a href="./docs/system-architecture.svg" title="Open the full-size, scrollable system architecture diagram">
    <img src="./docs/system-architecture.svg" alt="System architecture: pasted identifiers are split, classified as CIN, LLPIN, or unknown, processed through their respective parser and rules, combined into validation results, and displayed for copy or CSV export." width="760" />
  </a>
</p>

</details>

## 🔎 What gets checked

| Identifier | Format checked | Fields parsed |
| --- | --- | --- |
| **CIN** | 21 characters: `L` or `U`, 5 digits, 2 letters, 4 digits, 3 letters, 6 digits | Listing status, industry code, state/ROC code, incorporation year, company category code, registration sequence |
| **LLPIN** | 3 letters, optionally one hyphen, then 4 digits; for example `AAA1234` or `AAA-1234` | Three-letter segment and four-digit sequence |

The verified state-code mapping `MH → Maharashtra` is displayed by the checker. The mapping is based on the government-published [State code and TIN number correlation table](https://ddvat.gov.in/docs/List%20of%20State%20Code.pdf), which lists Maharashtra with state code MH. **Only MH currently has a state label:** other two-letter codes are checked for structure but are not looked up or confirmed as CIN state/ROC codes.

The MCA CDM [CIN metadata](https://www.mcacdm.nic.in/docs/metadata.pdf) identifies characters 13–15 as the company type, but does not provide an exhaustive public code-to-label list. The checker labels codes corroborated by official records: `GOI`, `NPL`, `OPC`, `PLC`, `PTC`, and `SGC`. Evidence includes the government [Company Master Data](https://tn.data.gov.in/catalog/company-master-data) records and a [BARC Section 8 company notice](https://www.barc.gov.in/technologies/advtcompliance_agency_aug2025.pdf). This is a verified subset, not a claim that every possible code is covered; other codes remain unmapped rather than guessed. Industry codes are displayed but not looked up. These format checks do not prove registration or current status.

## 🚀 Run locally

**Requirements:** Node.js and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. Enter one identifier per line, or choose **Load sample**. Press **Ctrl+Enter** (Windows/Linux) or **⌘+Enter** (macOS) to check the input.

## 🧪 Tests and production build

```bash
npm test
npm run build
```

`npm test` runs the Vitest suite. `npm run build` runs the TypeScript build and creates the static site in `dist/`.

## 🗂️ Project structure

```text
src/
├── App.tsx                  App interface and result actions
├── engine/
│   ├── normalizeInput.ts    Split input and enforce batch limits
│   ├── classifyIdentifier.ts
│   ├── parseCIN.ts
│   ├── validateCIN.ts
│   ├── parseLLPIN.ts
│   ├── validateLLPIN.ts
│   └── batchProcessor.ts    Process rows and mark duplicates
├── data/                    CIN reference dictionaries
├── types/                   Shared TypeScript types
├── utils/csvExport.ts       CSV serialization
├── App.test.tsx
└── engine/batchProcessor.test.ts
```

## 🔒 Privacy and limits

- The app processes pasted identifiers in the browser; it has no app API or database.
- Input is limited to **5,000 non-empty lines** and **1 MiB**. Over-limit input is rejected, not truncated.
- CSV values are quoted and quotes are escaped. Formula-like values receive a leading apostrophe during CSV export.
- Clipboard access and file downloads use browser features and may depend on browser permissions.

## 🚢 Deployment

The repository includes a GitHub Actions workflow at [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml). On pushes to `main` or a manual workflow run, it installs dependencies, runs tests, builds the site, and deploys `dist/` to GitHub Pages. The production base path in `vite.config.ts` is `/cin-checker/`.

For official company or LLP status, use [MCA Master Data Services](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html).
