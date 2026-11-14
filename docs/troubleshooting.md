# Test Diagnostics & Engineering Troubleshooting Guide

## 1. Overview & Diagnostic Philosophy

When an end-to-end or integration test fails, junior engineers often immediately rerun the test hoping it passes. A Senior SDET follows a disciplined triage protocol: **isolate, classify, diagnose via telemetry, and document root cause before making changes**.

This repository is instrumented with multi-layered diagnostic capture:
- **HTML Visual Report:** Interactive step-by-step breakdown with screenshots, DOM snapshots, and timing histograms (`artifacts/reports/html/index.html`).
- **JUnit XML Report:** CI-compatible structured metrics ingested by GitHub Actions and build dashboards (`artifacts/reports/junit/results.xml`).
- **Trace Viewer Archives:** Complete execution recordings capturing DOM snapshots before/after every action, network waterfall, console logs, and source code context (`artifacts/test-results/**/trace.zip`).
- **Video & Screenshots:** Captured on failure (`screenshot: 'only-on-failure'`).

---

## 2. Essential Diagnostic CLI Commands

### 2.1 Viewing Reports and Traces

```bash
# Open interactive HTML report from the last test execution
npx playwright show-report artifacts/reports/html

# Open Playwright Trace Viewer for a specific failing test
npx playwright show-trace artifacts/test-results/<test-directory>/trace.zip

# Run a specific failing test in interactive Debugger mode with Step-Over inspection
npx playwright test tests/e2e/checkout/checkout-journey.spec.ts --debug

# Run a test in headed mode (visible Chrome browser) with 1 worker
HEADLESS=false npx playwright test tests/e2e/checkout/checkout-journey.spec.ts --workers=1
```

### 2.2 Running Targeted Diagnostics

```bash
# Execute only Smoke tests across desktop Chrome
npx playwright test tests/e2e/smoke/ --project=chromium

# Execute only API Contract tests (no browser overhead)
npx playwright test tests/api/ --project=api

# Run only failing/retried tests from the previous run
npx playwright test --last-failed
```

---

## 3. Failure Mode Diagnostic Matrix

| Error Signature | Failure Category | Probable Root Cause | Immediate Triage Action |
|---|---|---|---|
| `TimeoutError: locator.click: Timeout exceeded. element is not enabled` | `AUTOMATION_DEFECT` / `PRODUCT_DEFECT` | Preceding reactive form is invalid (e.g. required field missing or regex validator failed). | Inspect DOM attributes in trace; verify input values against reactive form rules (e.g. numeric-only `account_number`). |
| `expect(received).toHaveURL(expected). Received: "https://.../"` | `AUTOMATION_DEFECT` | Angular SPA client-side state update does not alter URL bar (e.g. modern HTTP `QUERY` method). | Replace `toHaveURL` with `page.waitForResponse(r => r.request().method() === 'QUERY')`. |
| `Account locked, too many failed attempts` | `ENVIRONMENT_FLAKE` | Public shared account (`customer@practicesoftwaretesting.com`) locked by concurrent users. | Use `CustomerFactory.createRegisterPayload()` to create an isolated dedicated customer identity. |
| `TypeError: Cannot read properties of undefined (reading 'filter')` | `AUTOMATION_DEFECT` | API client method returned Playwright `APIResponse` object instead of parsed JSON body. | Await `(await response.json()) as PaginatedResponse<T>` before filtering. |
| `HTTP 429 Too Many Requests` | `TIMEOUT_RATE_LIMIT` | Concurrency saturation triggered Cloudflare anti-bot rate-limiting. | Reduce worker count to `--workers=1` or `--workers=2`; check `playwright.config.ts`. |
| `HTTP 500 / 502 / 503 Internal Server Error` | `PRODUCT_DEFECT` / `ENVIRONMENT_FLAKE` | Backend Laravel crash or unhandled SQL exception. | Check Laravel exception payload in network response tab; log defect ticket. |

---

## 4. Playwright Trace Viewer Investigation Protocol

When a test fails in CI or locally, the trace file is the single source of truth:

```mermaid
sequenceDiagram
    autonumber
    actor Engineer as SDET / Developer
    participant Trace as Playwright Trace Viewer
    participant Timeline as Action Filmstrip
    participant Network as Network Waterfall
    participant Console as Console & Source
    
    Engineer->>Trace: npx playwright show-trace artifacts/test-results/<dir>/trace.zip
    Trace->>Timeline: Scrub along timeline to inspect visual DOM before/after click
    Trace->>Network: Filter for red 4xx/5xx requests or pending aborted calls
    Trace->>Console: Check for uncaught Angular zone.js or hydration exceptions
    Trace->>Trace: Inspect Locator Call Log to see failed condition (e.g. 'element is not visible')
```

### Key Trace Inspection Steps:
1. **Action Call Log:** Inspect the exact wait conditions Playwright checked before timing out (e.g., `waiting for element to be visible, enabled and stable`).
2. **Before / After Snapshots:** Compare the DOM snapshot *before* the action was initiated versus *after*. Verify whether an element was overlaid by a modal, toast notification, or sticky navbar.
3. **Network Tab:** Verify that the preceding API request completed with HTTP 200 before the UI assertion was evaluated.

---

## 5. Automated Failure Classification Utility

To automatically categorize test results in CI, the repository provides [`FailureClassifier`](file:///Users/satyam/Documents/E-com/src/utilities/failure-classifier.ts):

```typescript
import { FailureClassifier, FailureCategory } from '@utilities/failure-classifier';

// Pass error object and optional HTTP status
const result = FailureClassifier.classify(testError, responseStatus);
console.log(`[Category]: ${result.category}`);
console.log(`[Reason]: ${result.reason}`);
console.log(`[Action]: ${result.recommendedAction}`);
```

---

## 6. Formal Product Defect Reporting Standard

When a test failure is classified as `PRODUCT_DEFECT`, log a bug ticket adhering to the following structure:

```markdown
### Summary
[Checkout] Step 4 Finish button remains disabled when entering valid alphanumeric IBAN

### Severity / Priority
Major / P1

### Environment
- Target: https://practicesoftwaretesting.com (Sprint 5, Angular 20.0.5, Laravel 13)
- Browser: Chromium 157.0 / Firefox 157.0 / WebKit 18.4

### Preconditions
1. Active shopping cart containing 1 in-stock item.
2. Authenticated user logged in during checkout wizard.
3. Step 3 (Billing Address) completed.

### Steps to Reproduce
1. Navigate to `/checkout`.
2. Proceed through Step 1 and Step 2.
3. Complete Step 3 with valid US/NL address.
4. On Step 4, select Payment Method: "Bank Transfer".
5. Enter Bank Name: "Global Reserve Bank", Account Name: "Jane Doe".
6. Enter Account Number: "NL91ABNA0417164300" (valid Dutch IBAN).

### Expected Behavior
- The form should accept valid alphanumeric IBAN formatting and enable the "Check payment" button.

### Actual Behavior
- The form regex validator strictly accepts pure numeric digits (`^[0-9]+$`). Any alphanumeric characters fail validation, keeping the "Check payment" button disabled without any user-facing error message explaining the format constraint.

### Supporting Artifacts
- Attached: `trace.zip`, `test-failed-1.png`, and JUnit failure log snippet.
```
