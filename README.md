# FileSure CIN & LLPIN Checker

Client-only React, Vite, and TypeScript application for structural parsing of Indian CIN and LLPIN identifiers. No identifier data is sent to a server or persisted by the app.

## Run locally

```sh
npm install
npm run dev
npm test
npm run build
```

## Validation boundaries

- CIN is parsed into its 21-character components; LLPIN accepts three ASCII letters, an optional single hyphen, and four ASCII digits.
- The engine checks format, not company existence, registration, or status.
- State/ROC and company-category mappings are deliberately not populated: an official MCA reference table for those codes has not yet been verified for this project. Those codes are separately reported as unverified instead of being assigned guessed names.
- Five-digit industry segments are displayed as supplied. No authoritative code list is bundled, so no industry-code existence claim is made.
- MCA provides a master-data service for authoritative company/LLP record lookups: [MCA Master Data Services](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html). That service is not queried by this client-side tool.
- CSV cells are quoted with embedded quotes doubled. Cells beginning with optional whitespace followed by `=`, `+`, `-`, or `@` are prefixed with an apostrophe to reduce spreadsheet formula-injection risk.

## Input limits

The checker accepts at most 5,000 non-empty lines and 1,048,576 UTF-8 bytes of raw input. It rejects over-limit submissions; it never truncates input.
