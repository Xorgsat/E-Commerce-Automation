# Toolshop — E-Commerce E2E Test Automation Engineering Framework

> **Enterprise-Grade Multi-Layer E2E, Integration, API Contract, and Quality Engineering Repository**  
> Targeting the public demonstration platform [Practice Software Testing (Toolshop v5.0)](https://practicesoftwaretesting.com/) (API: [api.practicesoftwaretesting.com](https://api.practicesoftwaretesting.com/)).

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-blue.svg)](https://www.typescriptlang.org/)
[![Playwright](https://img.shields.io/badge/Playwright-1.51.0-orange.svg)](https://playwright.dev/)
[![Python Version](https://img.shields.io/badge/python-3.9%2B-blue.svg)](https://www.python.org/)
[![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-blueviolet.svg)](.github/workflows)
[![Architecture](https://img.shields.io/badge/Architecture-ADR%20Governed-success.svg)](docs/architecture.md)

---

## 1. Executive Summary & Business Context

**Toolshop** is a full-stack, distributed e-commerce application comprising an **Angular 20 Single Page Application (SPA)** client and a **Laravel 13 REST API** backend powered by an SQLite database. 

This repository represents an enterprise-grade test automation and quality engineering solution architected to satisfy the rigorous reliability, performance, and maintainability requirements of modern software development organizations. Designed from the ground up by a **Principal SDET / Staff Automation Architect**, it provides:

- **Full-Journey E2E Validation:** End-to-end user journeys covering catalog search, multi-faceted filtering, reactive shopping carts, multi-step checkouts (Guest and Authenticated), customer invoice generation, and account profile management.
- **Cross-Layer Integration & Async Polling:** Cross-system consistency audits (UI-to-API state verification, cache synchronization) and resilient asynchronous polling (`pollUntil`) with exponential backoff for deferred backend jobs (such as PDF generation).
- **Comprehensive API Contract Testing:** Exhaustive validation of backend routes across HTTP `GET`, `POST`, `PUT`, `DELETE`, and RFC draft `QUERY` methods with schema validation and error contract enforcement.
- **Hybrid TypeScript/Python Quality Architecture:** Playwright TypeScript harness for high-velocity browser/API automation coupled with independent Python quality tooling for binary PDF invoice stream parsing (`pypdf`) and live OpenAPI 3.x contract drift auditing.
- **Zero-Flakiness & Target Protection:** Built-in concurrency bounds (strictly $\le 2$ workers against public demo environments), automated cart state teardown via `LifecycleManager`, and an automated `FailureClassifier` engine.
- **Production CI/CD Pipelines:** GitHub Actions workflows for rapid PR gates (<3 min), full regression suites with environment switching, and nightly scheduled cross-browser monitoring (Chromium, Firefox, WebKit, Mobile Chrome).

---

## 2. High-Level System & Framework Architecture

```mermaid
flowchart TD
    subgraph Test_Harness ["Test Automation Engineering Framework (TypeScript & Playwright)"]
        CLI["CLI / GitHub Actions CI/CD"] --> Runner["Playwright Test Runner (v1.51.0)"]
        Runner --> Config["Multi-Env Config & Zod Schema Validation"]
        Runner --> Fixtures["Custom Fixtures (test.fixture, auth.fixture)"]
        
        Fixtures --> PageObjects["Page Objects (Catalog, ProductDetail, Cart, Checkout, Invoices)"]
        Fixtures --> ComponentObjects["Component Objects (HeaderNavbar, ToastNotification, Pagination)"]
        Fixtures --> ApiClients["Typed API Clients (Auth, Products, Cart, Invoices)"]
        Fixtures --> DataFactories["Data Factories (Customer, Address, Cart)"]
        Fixtures --> Utilities["Utilities (AsyncPoller, FailureClassifier, LifecycleManager)"]
    end

    subgraph Python_Quality_Tooling ["Python Quality Tooling Layer"]
        PythonBridge["Node child_process Bridge"] --> PDFValidator["PDF Invoice Validator (pypdf CLI)"]
        PythonBridge --> OpenApiAuditor["OpenAPI Contract Auditor (audit_contracts.py)"]
    end

    subgraph Target_System ["Target Under Test (Toolshop v5.0)"]
        SPA["Angular 20 SPA Frontend\n(practicesoftwaretesting.com)"]
        API["Laravel 13 REST API Backend\n(api.practicesoftwaretesting.com)"]
        SQLite[("Database / Storage Engine")]
        SPA <--> API
        API <--> SQLite
    end

    PageObjects -->|User Actions & DOM Assertions| SPA
    ComponentObjects -->|Modular UI Component Validation| SPA
    ApiClients -->|HTTP GET / POST / PUT / DELETE / QUERY| API
    Utilities -->|Cart Teardown & Polling| API
    Test_Harness --> PythonBridge
    PDFValidator -->|Binary %PDF-1.7 Stream Parsing| API
    OpenApiAuditor -->|OpenAPI 3.x Schema Drift Analysis| API
```

### Architectural Decisions (ADRs) Summary

The design decisions governing this repository are formally documented in [`docs/architecture.md`](docs/architecture.md):
- **ADR-001 (Playwright over Cypress/Selenium):** Selected Playwright for native multi-context isolation, zero-flake auto-waiting, built-in network interception, and first-class Chromium, Firefox, WebKit, and mobile viewport support.
- **ADR-002 (Hybrid TS/Python Architecture):** TypeScript for real-time browser/API test orchestration; standalone Python for deep binary PDF inspection (`pypdf`) and OpenAPI contract analysis via clean POSIX CLI/JSON bridges.
- **ADR-003 (Component Object + Page Object Composition):** Complex shared UI elements (e.g. `HeaderNavbar`, `ToastNotification`, `PaginationBar`) modeled as composable components injected into higher-level Page Objects.
- **ADR-004 (Typed API Layer & Public Cart Teardown):** Direct HTTP clients utilizing Playwright `request` context, featuring automated teardown via `DELETE /carts/{id}` to avoid polluting shared public infrastructure.
- **ADR-005 (Explicit Async Poller over Arbitrary Sleeps):** Strict zero-arbitrary-timeout rule; deferred states (e.g., asynchronous PDF generation) synchronized via `pollUntil` with exponential backoff and timeout caps.
- **ADR-006 (Automatic Failure Classification):** Automated classification of test failures into `PRODUCT_DEFECT`, `AUTOMATION_DEFECT`, `ENVIRONMENT_FLAKE`, or `TIMEOUT_RATE_LIMIT`.
- **ADR-007 (Rate-Limited Concurrency):** Bound to 2 parallel workers max to respect shared public sandbox capacity without triggering 429/503 rate-limiting.
- **ADR-008 (Multi-Environment Zod Validation):** Strict runtime validation of configuration variables (`BASE_URL`, `API_URL`, `ADMIN_EMAIL`) via Zod schema before test execution starts.

---

## 3. Repository Directory Structure

```
toolshop-e2e-automation/
├── .github/
│   └── workflows/
│       ├── pull-request.yml          # Fast PR validation gate (<3 min, lint, API, smoke)
│       ├── regression.yml            # Full multi-browser regression suite (prod/bugs envs)
│       └── scheduled.yml             # Nightly cross-browser monitor (02:00 UTC)
├── artifacts/
│   ├── reports/
│   │   ├── html/                     # Interactive visual HTML test execution report
│   │   └── junit/                    # CI-compatible structured JUnit XML results
│   └── test-results/                 # Failure traces (trace.zip), screenshots, and videos
├── config/
│   └── environments.ts               # Multi-environment configuration & Zod schema validation
├── docs/
│   ├── application-analysis.md       # Target system analysis (Angular 20 SPA & Laravel 13)
│   ├── architecture.md               # Core framework architecture & ADRs 001–008
│   ├── browser-coverage.md           # Cross-browser matrix & mobile viewport certification
│   ├── ci-cd.md                      # CI/CD pipeline design, triggers, caching & runbooks
│   ├── implementation-plan.md        # 14-phase implementation roadmap and status tracking
│   ├── openapi-audit-report.md       # Live OpenAPI 3.x contract audit report (Toolshop v5.0)
│   ├── reliability.md                # Flakiness mitigation, failure classifier & retry SLAs
│   ├── test-matrix.md                # 63-scenario traceability matrix & requirement mapping
│   └── troubleshooting.md            # Triage runbook, failure modes & defect report templates
├── python-tools/
│   ├── openapi-audit/
│   │   ├── audit_contracts.py        # OpenAPI 3.x contract drift auditor CLI
│   │   └── requirements.txt          # Python dependencies (standard library)
│   └── pdf-validation/
│       ├── validate_invoice.py       # Standalone pypdf invoice stream validator CLI
│       └── requirements.txt          # Python dependencies (pypdf>=4.0.0)
├── src/
│   ├── api/
│   │   ├── clients/
│   │   │   └── ApiClient.ts          # Base typed HTTP client wrapper with auth handling
│   │   └── services/
│   │       ├── AuthApiService.ts     # Customer login, registration & profile API service
│   │       ├── CartApiService.ts     # Cart creation, item management & abandoned cart service
│   │       ├── InvoiceApiService.ts  # Invoices, PDF download status & payment verification
│   │       └── ProductApiService.ts  # Catalog query, brands, categories & stock service
│   ├── data/
│   │   ├── AddressFactory.ts         # Deterministic & randomized address data generator
│   │   ├── CartFactory.ts            # Cart payload builder with SKU and quantity modeling
│   │   └── CustomerFactory.ts        # Valid & invalid customer credential generator
│   ├── fixtures/
│   │   ├── auth.fixture.ts           # Pre-authenticated session injection fixture
│   │   └── test.fixture.ts           # Root test fixture injecting POMs, APIs, and factories
│   ├── models/
│   │   ├── auth.types.ts             # TypeScript interfaces for login/registration contracts
│   │   ├── cart.types.ts             # Cart line items, session payloads & schema interfaces
│   │   ├── customer.types.ts         # User profiles, addresses & credential types
│   │   ├── invoice.types.ts          # Invoice summaries, line items & status contracts
│   │   └── product.types.ts          # Products, brands, categories & RFC QUERY payloads
│   ├── pages/
│   │   ├── components/
│   │   │   ├── BaseComponent.ts      # Abstract component wrapper with scoped locators
│   │   │   ├── HeaderNavbar.ts       # Global navigation bar & reactive cart badge component
│   │   │   ├── PaginationBar.ts      # Responsive pagination controls component
│   │   │   └── ToastNotification.ts  # Angular ngx-toastr alerts & flash message component
│   │   └── page-objects/
│   │       ├── BasePage.ts           # Abstract base page with networkidle & title assertions
│   │       ├── CartPage.ts           # Shopping cart inspection, quantity update & item deletion
│   │       ├── CheckoutPage.ts       # 4-step checkout journey (Sign-in, Address, Payment, Finish)
│   │       ├── HomePage.ts           # Catalog discovery, faceted filtering, search & sorting
│   │       ├── LoginPage.ts          # Customer authentication page & error banner handler
│   │       └── ProductDetailPage.ts  # Product specifications, stock verification & add-to-cart
│   └── utilities/
│       ├── async-poller.ts           # Generic exponential backoff polling utility (pollUntil)
│       ├── failure-classifier.ts     # Automated error categorization engine
│       └── lifecycle.manager.ts      # Cart teardown & test asset garbage collection manager
├── tests/
│   ├── api/
│   │   ├── auth-api.spec.ts          # Customer registration, login & profile API contracts
│   │   ├── cart-api.spec.ts          # Cart lifecycle & abandoned cart API contracts
│   │   └── products-api.spec.ts      # Product catalog, brand/category & search API contracts
│   ├── e2e/
│   │   ├── authentication/
│   │   │   └── auth-state.spec.ts    # Login, registration, invalid credentials & session persistence
│   │   ├── cart/
│   │   │   └── cart-management.spec.ts # Cart badge sync, quantity modification & empty state
│   │   ├── checkout/
│   │   │   └── checkout-journey.spec.ts# Authenticated & guest checkout with multi-payment methods
│   │   ├── discovery/
│   │   │   └── catalog-discovery.spec.ts# Search, category/brand facets, RFC QUERY & price sort
│   │   ├── invoices/
│   │   │   └── pdf-validation.spec.ts# API & UI invoice PDF download + Python bridge validation
│   │   └── smoke/
│   │       └── smoke.spec.ts         # Critical path availability & responsive viewport sanity
│   ├── integration/
│   │   ├── cart-sync.spec.ts         # UI-to-API cart synchronization consistency (INT-002)
│   │   ├── checkout-invoice.spec.ts  # Account dashboard sync & async PDF polling (INT-004, INT-005)
│   │   └── product-consistency.spec.ts# UI catalog vs REST API catalog consistency (INT-001)
│   └── unit/
│       └── failure-classifier.spec.ts# Unit validation of automatic failure classification engine
├── .env.example                      # Multi-environment configuration template
├── package.json                      # Dependencies, package metadata & test scripts
├── playwright.config.ts              # Playwright configuration, projects, workers & reporters
└── tsconfig.json                     # TypeScript compiler configuration & path mappings
```

---

## 4. Prerequisites & Environment Setup

### Prerequisites
- **Node.js:** v20.x or higher (`node -v`)
- **npm:** v10.x or higher (`npm -v`)
- **Python:** v3.9 or higher with `pip` (`python3 --version`)
- **Operating Systems Supported:** macOS (Darwin arm64/x64), Linux (Ubuntu 22.04+), Windows (WSL2 recommended)

### 1. Repository Setup & Dependencies Installation
```bash
# Clone the repository
git clone <repository-url>
cd E-com

# Install Node.js dependencies
npm install

# Install Playwright browser engines (Chromium, Firefox, WebKit)
npx playwright install --with-deps

# Install Python quality tooling dependencies
pip3 install -r python-tools/pdf-validation/requirements.txt
```

### 2. Environment Configuration
The test harness utilizes `dotenv` coupled with **Zod** schema parsing to validate runtime environment configuration before launching tests. Copy the template and customize as required:

```bash
cp .env.example .env
```

#### `.env` Configuration Variables:
```ini
# Base Application URL (Toolshop Angular SPA)
BASE_URL=https://practicesoftwaretesting.com

# Backend API URL (Toolshop Laravel REST API)
API_URL=https://api.practicesoftwaretesting.com

# Target Environment Preset ('production' | 'with-bugs')
APP_ENV=production

# Seeded Customer Test Credentials
TEST_USER_EMAIL=customer@practicesoftwaretesting.com
TEST_USER_PASSWORD=welcome01

# Seeded Admin Credentials
ADMIN_EMAIL=admin@practicesoftwaretesting.com
ADMIN_PASSWORD=welcome01

# Concurrency & Timeout Safeguards
WORKERS=2
RETRIES=0
HEADLESS=true
```

---

## 5. CLI Test Execution Commands & Runbook

### Quickstart & Verification
```bash
# Validate TypeScript compilation without executing tests
npm run typecheck

# Run fast critical-path smoke tests (<10 seconds)
npm run test:smoke
```

### Targeted Test Suites
```bash
# Run all Core End-to-End user journeys (Discovery, Cart, Checkout, Invoices)
npm run test:e2e

# Run backend REST API contract validation tests
npm run test:api

# Run cross-layer UI/API integration tests with async polling
npm run test:integration

# Run invoice PDF validation suite via Python bridge
npm run test:pdf

# Run unit tests for framework utilities (FailureClassifier)
npm run test:unit
```

### Cross-Browser Matrix Execution
```bash
# Execute suite against Google Chrome / Chromium engine
npm run test:chromium

# Execute suite against Mozilla Firefox engine
npm run test:firefox

# Execute suite against Apple WebKit engine (Safari fidelity)
npm run test:webkit

# Execute suite against Mobile Chrome (Pixel 7 emulation)
npm run test:mobile
```

### Standalone Python Quality Tooling
```bash
# 1. Audit Live Toolshop OpenAPI 3.x Specification
python3 python-tools/openapi-audit/audit_contracts.py --output docs/openapi-audit-report.md

# 2. Standalone Invoice PDF Validation (CLI)
python3 python-tools/pdf-validation/validate_invoice.py \
  --file artifacts/temp/sample-invoice.pdf \
  --invoice-number INV-20260000038 \
  --expected-total 14.15 \
  --json
```

### Test Reporting & Diagnostic Inspection
```bash
# Open interactive Playwright HTML report in local browser
npm run report

# Inspect JUnit XML report generated for CI systems
cat artifacts/reports/junit/results.xml
```

---

## 6. Test Coverage Matrix & Traceability

The framework implements comprehensive test coverage across 8 functional domains, directly mapped to business scenarios cataloged in [`docs/test-matrix.md`](docs/test-matrix.md):

| Domain | Tag | Scenario Identifiers | Test Count | Key Features Validated |
|---|---|---|---|---|
| **Smoke Sanity** | `@smoke` | `SMK-001` .. `SMK-002` | 2 (x4 browsers) | Application shell availability, logo visibility, responsive mobile navigation collapse. |
| **Catalog Discovery** | `@discovery` | `DISC-001` .. `DISC-005` | 5 | Keyword search, brand facets, category filtering, RFC draft `QUERY` method, price sorting. |
| **Cart Management** | `@cart` | `CART-001` .. `CART-005` | 5 | Reactive badge updates, quantity modifications, price re-computation, cart item removal, empty cart DOM state. |
| **Checkout Journey** | `@checkout` | `CHK-001` .. `CHK-004` | 4 | Authenticated checkout, Guest checkout, Bank Transfer numeric account validation, Cash on Delivery, Order confirmation. |
| **Authentication** | `@auth` | `AUTH-001` .. `AUTH-008` | 8 | Valid login, invalid credentials error handling, session persistence via storageState, customer registration, duplicate email rejection. |
| **Invoices & PDF** | `@python-bridge` | `PDF-001` .. `PDF-002` | 2 (x4 browsers) | Direct API binary `%PDF-1.7` stream download, UI invoice dashboard download, Python `pypdf` structural validation. |
| **API Contracts** | `@api` | `API-001` .. `API-011` | 11 | Products CRUD, brand/category endpoints, cart persistence, auth tokens, checkout invoice generation. |
| **Integration & Polling**| `@integration` | `INT-001` .. `INT-005` | 4 | UI/API catalog consistency, UI/API cart synchronization, invoice account dashboard sync, deterministic asynchronous PDF polling (`pollUntil`). |
| **Framework Unit** | `@unit` | `UNIT-001` .. `UNIT-006` | 6 (x4 browsers) | Multi-category automated failure classification engine rules. |

---

## 7. Reliability, Flakiness Management & Target Hygiene

Operating robust test suites against a **public shared sandbox** requires strict reliability engineering to avoid false positives, rate-limiting, and test pollution:

### 1. Concurrency Bounds & Sandbox Protection
- Local and CI runs are strictly restricted to **2 parallel workers** (`workers: 2`). Uncontrolled concurrency against public demonstration targets triggers HTTP 429 (Too Many Requests) or SQLite database locks.

### 2. Zero Arbitrary Sleeps Policy
- `page.waitForTimeout()` is strictly prohibited across the codebase. All UI transitions, network requests, and DOM mutations synchronize via:
  - Playwright's native auto-waiting locators (`toBeVisible()`, `toBeEnabled()`).
  - Network response matchers: `page.waitForResponse(r => r.request().method() === 'QUERY')`.
  - The framework's custom `pollUntil` exponential backoff utility for deferred backend states.

### 3. Automatic Failure Classification Engine
The framework embeds an automated diagnostic classifier ([`src/utilities/failure-classifier.ts`](src/utilities/failure-classifier.ts)) that categorizes errors during test execution:
- **`PRODUCT_DEFECT`:** Unexpected HTTP 500 status codes, unhandled UI exceptions, or data assertion mismatches.
- **`AUTOMATION_DEFECT`:** Missing locator timeouts, element handle staleness, or syntax errors.
- **`ENVIRONMENT_FLAKE`:** Network resets (`ECONNRESET`), socket timeouts, or transient gateway failures (502/503/504).
- **`TIMEOUT_RATE_LIMIT`:** Rate-limiting responses (HTTP 429) or global execution timeouts.

### 4. Target Cleanliness & Asset Garbage Collection
- Shopping cart entities created during tests are registered with [`LifecycleManager`](src/utilities/lifecycle.manager.ts) and automatically deleted via `DELETE /carts/{cart_id}` during teardown fixtures, preventing cart accumulation on the public server.

---

## 8. Python Quality Engineering Tooling

This repository incorporates a hybrid TypeScript/Python architecture to leverage the distinct advantages of each language runtime:

### 1. Standalone PDF Invoice Validator CLI
- **Path:** [`python-tools/pdf-validation/validate_invoice.py`](python-tools/pdf-validation/validate_invoice.py)
- **Engine:** Built with `pypdf` to parse genuine `%PDF-1.7` binary streams without requiring Node canvas bindings or heavyweight headless browser rendering.
- **Validation Capabilities:**
  - Verifies PDF structural integrity and non-zero byte stream.
  - Extracts text across all pages and inspects metadata.
  - Validates exact invoice number formatting (`INV-YYYY...`).
  - Validates payment method labels (e.g. `Cash on Delivery`, `Bank Transfer`).
  - Validates line items and performs mathematical floating-point comparisons on grand totals.
  - Outputs structured JSON for automated ingestion by CI systems or TypeScript test fixtures.

### 2. OpenAPI Contract Drift Auditor CLI
- **Path:** [`python-tools/openapi-audit/audit_contracts.py`](python-tools/openapi-audit/audit_contracts.py)
- **Engine:** Pure Python 3 standard library utility auditing live OpenAPI specifications.
- **Auditing Capabilities:**
  - Connects to live OpenAPI endpoints (or local JSON specs) to catalog all documented routes.
  - Audits standard HTTP methods (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`) and custom RFC draft verbs (`QUERY`).
  - Emits comprehensive Markdown audit summaries (e.g., [`docs/openapi-audit-report.md`](docs/openapi-audit-report.md)) detailing operation counts, schema definitions, and contract anomalies.

### 3. Bidirectional TypeScript/Python Subprocess Bridge
The TypeScript test harness executes Python tooling via Node's `child_process.execFile` asynchronously:
```typescript
const { stdout } = await execFileAsync('python3', [
  'python-tools/pdf-validation/validate_invoice.py',
  '--file', downloadedPdfPath,
  '--invoice-number', targetInvoiceNumber,
  '--expected-total', expectedTotal.toString(),
  '--json'
]);
const result = JSON.parse(stdout);
expect(result.valid).toBe(true);
```

---

## 9. CI/CD Automation & GitHub Actions Pipelines

The repository features three dedicated GitHub Actions workflows documented in [`docs/ci-cd.md`](docs/ci-cd.md):

```mermaid
flowchart LR
    PR[Pull Request Opened / Synced] --> PR_Gate[Pull Request Gate Workflow\n- Typecheck\n- API Contract Tests\n- Desktop & Mobile Smoke]
    
    Merge[Merge to main / Workflow Dispatch] --> Regression[Full Regression Pipeline\n- Matrix: Chromium, Firefox, WebKit\n- Full E2E & Integration Suites\n- Python PDF Validation\n- 30-day Artifact Retention]
    
    Cron[Nightly Schedule 02:00 UTC] --> Scheduled[Cross-Browser Nightly Monitor\n- 3-Engine Matrix Execution\n- Public Sandbox Drift Detection]
```

### Pipeline Key Features
1. **Concurrency Control:** `cancel-in-progress: true` prevents redundant runs on superseded pull request commits.
2. **Layered Dependency Caching:** Actions cache npm dependencies (`~/.npm`) and Playwright browser binaries (`~/.cache/ms-playwright`) to maintain fast cycle times.
3. **Artifact Retention:** Test results, failure traces (`trace.zip`), and interactive HTML reports are archived with 14-day (PR) and 30-day (Regression) retention policies.

---

## 10. Reporting, Diagnostics & Defect Triage

### Interactive Playwright HTML Report
The test harness generates an interactive HTML report stored at `artifacts/reports/html/index.html`. It provides:
- Visual step-by-step execution timelines.
- Color-coded pass/fail status across test suites and projects.
- Side-by-side failure screenshots captured at the point of assertion failure.
- Embedded Playwright trace downloads for interactive debugging.

### Trace Viewer Inspection Protocol
When an unexpected test failure occurs:
1. Locate the test execution trace in `artifacts/test-results/<test-name>/trace.zip`.
2. Launch the Playwright Trace Viewer locally:
   ```bash
   npx playwright show-trace artifacts/test-results/<test-directory>/trace.zip
   ```
3. Inspect DOM action snapshots, console errors, network requests/responses, and execution timing waterfalls.

For detailed triage procedures and defect reporting templates, refer to [`docs/troubleshooting.md`](docs/troubleshooting.md).

---

## 11. Live Application Discoveries & Real-World Edge Cases

During the architecture and test implementation of Toolshop v5.0, several real-world application behaviors were discovered and engineered into the framework:

1. **Angular 20 RFC Draft `QUERY` Method:**
   - Catalog filtering and sorting does not alter URL query parameters; instead, it issues HTTP `QUERY` requests to `/products` with a JSON payload (`by_category`, `by_brand`, `sort`). The framework synchronizes filtering actions via `page.waitForResponse(r => r.request().method() === 'QUERY')`.
2. **Conditional Empty Cart DOM Lifecycle:**
   - The Angular navbar uses `*ngIf="cart$ | async as cart"`. When empty, the cart badge element is completely absent from the DOM (`count === 0`); once an item is added, it renders reactively. Tests explicitly handle this conditional lifecycle.
3. **Checkout Step 2 User Branching:**
   - Authenticated users advance to address entry via `[data-test="proceed-2"]`; guest checkout users advance via `[data-test="proceed-2-guest"]`.
4. **Step 4 Numeric-Only Account Number Validation:**
   - Angular reactive form validation strictly enforces numeric characters (`^[0-9]+$`) for Bank Transfer account numbers; alphanumeric IBAN formats disable the submit button.
5. **Mobile Viewport Tabular Overflow:**
   - Table layouts in `/account/invoices` exceed 393px viewports on mobile devices; action buttons are safeguarded using `scrollIntoViewIfNeeded()` and `{ force: true }` dispatch to eliminate pointer interception from sticky headers.

---

## 12. Documentation Index

For exhaustive technical specifications, consult the dedicated engineering documents in the [`docs/`](docs/) directory:

- [**Application Analysis (`docs/application-analysis.md`)**](docs/application-analysis.md): Target system discovery, Angular SPA structure, and OpenAPI 3.2.0 route catalog.
- [**Architecture & ADRs (`docs/architecture.md`)**](docs/architecture.md): Architectural Decision Records, design patterns, and framework design rationale.
- [**Test Matrix & Traceability (`docs/test-matrix.md`)**](docs/test-matrix.md): Complete mapping of 63 test scenarios across business domains.
- [**Reliability & Flakiness Management (`docs/reliability.md`)**](docs/reliability.md): Worker concurrency bounds, failure classification engine, and retry SLAs.
- [**Cross-Browser Coverage (`docs/browser-coverage.md`)**](docs/browser-coverage.md): Desktop (Chromium, Firefox, WebKit) and Mobile browser certification.
- [**CI/CD Pipeline Architecture (`docs/ci-cd.md`)**](docs/ci-cd.md): GitHub Actions workflow specifications, caching strategies, and secrets management.
- [**Troubleshooting & Runbook (`docs/troubleshooting.md`)**](docs/troubleshooting.md): Triage runbook, Trace Viewer protocol, and defect templates.
- [**OpenAPI Audit Report (`docs/openapi-audit-report.md`)**](docs/openapi-audit-report.md): Automated audit results for the live Toolshop API v5.0.0.
- [**Implementation Roadmap (`docs/implementation-plan.md`)**](docs/implementation-plan.md): 14-phase implementation plan and completion milestones.

---

*Authored by Principal SDET & Staff Automation Architect — Toolshop E2E Quality Engineering.*
