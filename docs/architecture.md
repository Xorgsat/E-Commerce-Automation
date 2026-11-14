# Toolshop — Test Automation Architecture & Engineering Strategy

**Document Status:** Approved Architecture  
**Author:** Principal SDET / Staff Test Automation Architect  
**Version:** 1.0.0  
**Target Application:** Practice Software Testing (Toolshop v5.0)  

---

## 1. Executive Architectural Summary

This document establishes the architectural blueprint, testing strategy, design patterns, and engineering standards for the **Toolshop E2E Automation Engineering Project**. 

The goal of this system is to deliver a resilient, scalable, maintainable, and deterministic quality platform that models international product engineering standards. Rather than concentrating solely on superficial browser scripting, this architecture establishes an enterprise-grade multi-layer testing system combining:
1. **Playwright + TypeScript** for deterministic UI and API test automation, custom fixtures, type-safe API clients, and data factories.
2. **Layered Synergies (API-Assisted Preconditions & Postconditions)** to accelerate test execution while preserving genuine end-to-end fidelity.
3. **Python Verification Utilities** for specialized offline artifact validation (deep PDF document parsing and OpenAPI specification compliance auditing).
4. **Deterministic Isolation & Lifecycle Management** tailored to the operational realities of a shared multi-tenant e-commerce backend.

```mermaid
graph TD
    subgraph Test Execution Layer
        E2E["E2E Customer Journeys (UI)"]
        API_Tests["API Contract & Edge Tests"]
        Cross["UI/API Integration Tests"]
    end

    subgraph Framework Core (TypeScript)
        Fixtures["Playwright Custom Fixtures<br/>(DI & Lifecycle)"]
        POM["Page & Component Objects<br/>(DOM Encapsulation)"]
        API_Clients["Typed API Service Layer<br/>(Playwright APIRequestContext)"]
        Factories["Deterministic Data Factories<br/>(Dynamic ULID/Postcode Safe)"]
    end

    subgraph Secondary Verification (Python)
        PDF_Tool["Python Invoice PDF Validator<br/>(Structure, Text, Bytes)"]
        Spec_Tool["OpenAPI Contract Auditor<br/>(Route/Schema Coverage)"]
    end

    subgraph Target Application (Toolshop v5.0)
        SPA["Angular 20 SPA<br/>(Frontend Client)"]
        REST["Laravel 13 REST API<br/>(57 Paths / 81 Ops)"]
        DB["Shared MySQL / ULID Store"]
    end

    E2E --> POM
    E2E --> Fixtures
    Cross --> POM
    Cross --> API_Clients
    API_Tests --> API_Clients
    Fixtures --> API_Clients
    Fixtures --> Factories
    POM --> SPA
    API_Clients --> REST
    SPA --> REST
    REST --> DB
    E2E -.->|Downloaded PDF| PDF_Tool
    API_Clients -.->|Downloaded Spec| Spec_Tool
```

---

## 2. Testing Strategy & Execution Layers

A senior-level testing strategy recognizes that different risks must be addressed at different architectural layers. We reject the anti-pattern of testing everything through slow, fragile UI flows or substituting pure API unit tests for user experience validation.

```
                  ▲
                 / \
                /   \     E2E Customer Journeys (UI)
               / P0  \    - Checkout, Auth State, Full Funnel
              /-------\
             /  Cross  \   Cross-Layer Integration (UI + API)
            /   Layer   \  - State Consistency, Cart Sync, Invoicing
           /-------------\
          /  Component &  \ Page/Component Objects (UI Direct)
         /   Form Flows    \ - Filters, Sorting, Field Validation
        /-------------------\
       /    API Contracts    \ Playwright APIRequestContext
      /     & Edge Cases      \ - Schemas, Auth Rules, Error 4xx/5xx
     /-------------------------\
```

### 2.1 UI Automation Strategy (Playwright + TypeScript)
**Role:** Validate genuine customer purchasing journeys, user-perceived performance, DOM state transitions, client-side routing, and browser-specific behaviors.

**Scope of UI Responsibility:**
- **Navigation & Client Routing:** Verifying Angular HTML5 routing (`/`, `/checkout`, `/auth/login`, `/account/invoices/:id`).
- **Dynamic Asynchronous Content:** Filter interactions, live search query debouncing, instant sorting, and responsive pagination.
- **Form Controls & Client Validation:** Verifying user feedback, accessibility flags (`aria-invalid`), error banners (`data-test="email-error"`), and stepper transitions in the multi-step checkout wizard (`Archwizard`).
- **Critical Business Workflows:** 
  1. Discovery -> Cart Addition -> Checkout -> Order Placement.
  2. Customer Registration -> Form Validation -> Immediate Login.
  3. Invoice Viewing -> PDF Download Trigger.

**Strict Boundaries:**
- The UI layer will **not** be used to repeatedly set up complex background state (e.g. creating 10 catalog categories or seeding 50 invoices) when an API endpoint can accomplish this in milliseconds.
- Page objects will not perform business assertions; assertions remain in the test specifications.

### 2.2 API Automation Strategy (Playwright APIRequestContext)
**Role:** Validate backend integrity, HTTP contracts, security boundaries, business rule enforcement, and error responses.

**Scope of API Responsibility:**
- **HTTP Contract & Schema Validation:** Validating that endpoints return exact documented schemas, correct HTTP status codes (200, 201, 204, 400, 401, 403, 404, 422), and expected headers (`cache-control: max-age=120`, `content-type: application/pdf`).
- **Authentication & Security Boundaries:**
  - Token issuance via `POST /users/login`.
  - Enforcing 401 Unauthorized on protected routes (`GET /users/me`, `GET /invoices`) when called without Bearer tokens.
  - Enforcing 403 Forbidden on privileged operations (`DELETE /users/{userId}`) when invoked by standard users.
- **Business Logic & Edge Cases:**
  - The "Thor Hammer" single-item constraint.
  - Password leak detection filter (`422 Unprocessable Entity` for compromised passwords).
  - Country-to-Postcode locality verification (`AddressMatchesCountry` validator).
  - Cart calculation accuracy (subtotal, eco-discount calculation for A/B rated products, grand total).

### 2.3 API-Assisted Test Setup (Layer Synergy)
Where authorized, tests will utilize API operations to establish deterministic preconditions and inspect postconditions.

```mermaid
sequenceDiagram
    autonumber
    actor Test as E2E Test Spec
    participant API as API Client (APIRequestContext)
    participant Browser as Playwright Browser (Page)
    participant Server as Toolshop Backend

    Note over Test, Server: Phase 1: Fast API-Assisted Precondition Setup
    Test->>API: POST /carts (Create isolated cart)
    API->>Server: Initialize Cart Session
    Server-->>API: 201 Created (cart_id: "01M...")
    Test->>API: POST /carts/{cart_id} (Add in-stock product)
    API->>Server: Seed item into cart
    Server-->>API: 200 OK (item added)

    Note over Test, Server: Phase 2: Genuine UI Journey
    Test->>Browser: Inject cart_id into sessionStorage
    Test->>Browser: page.goto('/checkout')
    Browser->>Server: Render Checkout Wizard (Step 1 Cart Review)
    Test->>Browser: Complete Address Step & Select Payment (COD)
    Test->>Browser: Click Finish Order (data-test="finish")
    Browser->>Server: POST /invoices/guest
    Server-->>Browser: 201 Created (INV-20260000XX)
    Browser-->>Test: Assert Order Confirmation UI Displayed

    Note over Test, Server: Phase 3: Postcondition & Teardown
    Test->>API: GET /invoices/{invoice_number}/download-pdf-status
    API->>Server: Check Async Generation State
    Server-->>API: 200 OK (status: "COMPLETED")
    Test->>API: DELETE /carts/{cart_id} (Teardown mutable state)
    API->>Server: Purge cart data
    Server-->>API: 204 No Content
```

**Permitted API Shortcuts:**
- Retrieving an active, in-stock product ID dynamically before launching a UI test.
- Pre-authenticating a user via `POST /users/login` and injecting the JWT directly into `localStorage['auth-token']` for authenticated UI tests.
- Seeding a shopping cart via `POST /carts` and injecting `sessionStorage['cart_id']` when testing checkout steps 2–4.
- Verifying invoice status or PDF generation readiness via API after a UI order placement.
- Deleting test carts in test teardown via `DELETE /carts/{cartId}`.

**Prohibited API Shortcuts:**
- Skipping the UI checkout button click and claiming the UI checkout journey passed.
- Mocking out backend responses entirely in E2E tests (E2E tests must touch the real integrated system).

---

## 3. Core Architectural Principles

### Principle A — Separation of Concerns (Single Responsibility)
Each layer in the repository has a single, strictly bounded responsibility:
- **Test Specifications (`tests/`):** Define business scenarios, arrange preconditions, trigger actions, and perform assertions. Never contain raw CSS selectors, complex HTTP request logic, or direct DOM manipulation.
- **Page Objects (`src/pages/page-objects/`):** Encapsulate page layout, element locators, and user interactions. Return either void or component representations. Never contain test assertions.
- **Component Objects (`src/pages/components/`):** Encapsulate reusable UI fragments (Navbar, Product Card, Pagination, Notification Toast, Address Form).
- **API Clients (`src/api/`):** Encapsulate HTTP transport, path resolution, authorization header management, and typed deserialization.
- **Data Factories (`src/factories/`):** Generate cryptographically safe, unique, schema-valid test payloads.
- **Fixtures (`src/fixtures/`):** Manage dependency injection, environment context, and lifecycle hooks (`beforeEach`/`afterEach`).

### Principle B — Explicit Test Isolation & Zero Shared Mutable State
- Every test must execute within an independent sandbox.
- Tests must never rely on execution order or side effects produced by prior tests.
- Carts must be created per-test (`POST /carts`) and never shared across parallel workers.
- Browser contexts must be cleanly instantiated (`browser.newContext()`) with isolated `localStorage`, `sessionStorage`, and cookie jars.
- When existing shared users (`customer@practicesoftwaretesting.com`) are used for read-only flows, tests must **never** mutate shared user profile passwords or settings.
- When mutable accounts are required, unique timestamped identities (`test_user_<timestamp>_<uuid>@example.com`) are generated by data factories.

### Principle C — Diagnostics Over Blind Retries
- Retries mask root causes, delay CI feedback, and erode engineering trust.
- Local execution runs with **0 retries** to expose timing issues immediately.
- CI execution permits a maximum of **1 retry**, treated strictly as a diagnostic tool to classify flaky failures (e.g. environment network blips vs. application code regressions).
- Any failure automatically captures:
  1. Full Playwright Execution Trace (`trace.zip`) with network request/response log and DOM snapshot progression.
  2. Full-page failure screenshot.
  3. Browser console errors and unhandled exceptions.
  4. Structured diagnostic error logs detailing failure category, URL, worker ID, and retry attempt count.

### Principle D — High-Signal Maintainability & Composition Over Inheritance
- Deep inheritance hierarchies (e.g. `BasePage -> AbstractNavigationPage -> StorePage -> CheckoutPage`) are strictly rejected.
- We favor **composition**: Page objects compose reusable components (e.g., `CheckoutPage` contains an `AddressComponent`, `CartSummaryComponent`, and `PaymentComponent`).
- Locators prioritize semantic, resilient selectors in strict order of precedence:
  1. Built-in `data-test` attributes (e.g. `page.locator('[data-test="search-query"]')`).
  2. Playwright accessible locators (e.g. `page.getByRole('button', { name: 'Finish' })`).
  3. Stable ARIA attributes (e.g. `page.getByLabel('E-mail')`).
  4. Raw CSS/XPath is banned unless interacting with third-party un-instrumented markup.

### Principle E — Business-Oriented Test Design
Test specifications are written in the ubiquitous language of the business domain:
```typescript
// Good: Clear business intent, deterministic assertions
test('Customer completes guest checkout using cash on delivery', async ({ checkoutFlow, apiContext }) => {
  const customer = CustomerFactory.createGuestUser();
  await checkoutFlow.completeGuestPurchase(customer, 'cash-on-delivery');
  await expect(checkoutFlow.confirmationMessage).toBeVisible();
  await expect(checkoutFlow.invoiceNumber).toMatch(/^INV-\d{11}$/);
});

// Bad: Low-level implementation coupling, brittle steps
test('test checkout', async ({ page }) => {
  await page.click('#btn-step-1');
  await page.fill('#input_3', 'John');
  await page.click('#pay_cod');
  await page.click('.btn-primary');
});
```

---

## 4. Design Patterns & Architectural Mechanisms

| Pattern | Where Applied | Architectural Justification |
|---|---|---|
| **Page Object Model (POM)** | `src/pages/page-objects/` | Isolates test specifications from HTML structure. When a DOM selector or markup changes, only one page object method requires maintenance. |
| **Component Object Model (COM)** | `src/pages/components/` | Avoids duplicating locators for components shared across multiple views (e.g. `HeaderComponent` appears on every page; `ProductCardComponent` appears on Search, Home, and Categories). |
| **Dependency Injection (DI via Fixtures)** | `src/fixtures/` | Leverages Playwright's native fixture engine to inject typed page objects, API clients, and authenticated sessions into test functions on demand, guaranteeing automatic setup and teardown. |
| **Data Factory Pattern** | `src/factories/` | Centralizes creation of valid domain entities (Customers, Addresses, Carts, Payments). Guarantees adherence to complex backend rules (e.g. uncompromised passwords, matching postcodes). |
| **Typed Service Layer** | `src/api/services/` | Wraps raw HTTP endpoints into semantic domain operations (`authService.login()`, `cartService.createWithItem()`, `invoiceService.pollPdfStatus()`) while preserving access to raw `APIResponse` for contract testing. |
| **Builder Pattern (Selective)** | Complex Order Payloads | Used only where permutations of checkout or product request bodies justify a fluent configuration interface. Avoided for trivial objects. |

---

## 5. Technology Stack & Language Responsibility Split

### 5.1 Primary Platform: TypeScript + Node.js (Playwright)
TypeScript (under `strict: true`) is the core engineering platform. All browser automation, API contract validation, end-to-end user journeys, fixtures, factories, and CI workflows are written in TypeScript.

**Key Technical Decisions:**
- **Node.js LTS (v20+ / v22+):** Modern runtime supporting ES modules and fast execution.
- **@playwright/test:** Industry-standard test runner providing unified UI and API testing, auto-waiting, web-first assertions, multi-context isolation, and cross-browser support.
- **Strict Typing:** No implicit `any`, strict null checks, explicit function return types on public APIs, and interface contracts matching OpenAPI models.

### 5.2 Secondary Platform: Python 3
Python is utilized **exclusively** for specialized tasks where its native library ecosystem provides superior capability and independent validation:

```mermaid
graph LR
    subgraph TypeScript Test Runner
        TS_Test["Playwright Test"] -->|Executes Checkout| UI_Flow["UI Order Placement"]
        UI_Flow -->|Triggers Download| PDF_File["invoice_INV-xxx.pdf"]
        TS_Test -->|Invokes Subprocess| Py_Runner["Python Runner"]
    end

    subgraph Python Tooling
        Py_Runner --> PDF_Validator["PDF Validation Engine<br/>(pypdf / pdfplumber)"]
        PDF_Validator -->|Checks Content & Tables| Check_Result["Validation Report + Exit Code"]
    end

    Check_Result -->|Asserts Exit Code == 0| TS_Test
```

**Specific Python Applications:**
1. **Invoice PDF Structural & Text Validation (`python-tools/pdf-validation/`):**
   - *Problem:* Web browser test engines cannot deeply inspect binary PDF stream structures, font encodings, embedded metadata, tabular cell alignment, or verify that a rendered invoice actually contains the legal business header, line items, and correct math.
   - *Solution:* A lightweight Python CLI tool leveraging `pypdf` to parse binary PDF files, assert document validity (`%PDF-1.7`), verify metadata (Author: Testsmith / Toolshop), extract text tables, and assert that the invoice number, billing address, and calculated totals match expected data.
2. **OpenAPI Specification Auditing (`python-tools/openapi-audit/`):**
   - *Problem:* Ensure that as the Toolshop API evolves across sprints, our test framework maintains full awareness of undocumented parameters, deprecated endpoints, or missing response schemas.
   - *Solution:* An independent Python utility that ingests `/docs?api-docs.json`, validates spec conformity, and flags drift against implemented API client methods.

**Guardrail:** Python will **not** be used to duplicate Playwright's API or UI tests.

---

## 6. Asynchronous Behavior & Synchronization Philosophy

Single-Page Applications built on Angular present asynchronous challenges: client-side view rendering, Transloco translation bundle loading, RxJS stream resolution, and background queue workers.

### 6.1 Zero Arbitrary Sleeps Policy
The framework strictly prohibits arbitrary delays (`page.waitForTimeout(5000)`, `time.sleep()`). Arbitrary delays cause test suites to run sluggishly while failing unpredictably under system load.

### 6.2 Deterministic Synchronization Strategies

| Async Challenge | Unreliable Anti-Pattern | Deterministic Senior SDET Strategy |
|---|---|---|
| **Dynamic Element Visibility** | `sleep(3000)` then click | **Playwright Auto-Waiting:** Built-in actionable checks (visible, stable, enabled, editable) before every interaction. |
| **Catalog Filtering & Sorting** | Waiting for DOM timeout | **Web-First Assertions with Predicates:** `await expect(page.locator('[data-test="product-name"]')).toHaveText(['Expected A', ...])` with automatic retry polling. |
| **SPA Route Transitions** | Immediate selector assertion | `await page.waitForURL('**/checkout')` followed by verifying root wizard container readiness. |
| **RxJS Cart Badge Synchronization** | Sleep after Add to Cart | `await expect(page.locator('[data-test="cart-quantity"]')).toHaveText(expectedQty)`. |
| **Backend Async PDF Generation** | Immediate PDF download call | **API Status Polling with Exponential Backoff:** Polling `GET /invoices/{num}/download-pdf-status` until `status === 'COMPLETED'`. |
| **Network Settling** | `networkidle` (brittle on SPAs) | Wait for specific predictable API response: `await page.waitForResponse(resp => resp.url().includes('/products') && resp.status() === 200)`. |

---

## 7. Reliability, Flakiness & Parallelism Architecture

### 7.1 Test Isolation Model
- **Process Level:** Playwright launches independent worker processes. Each worker operates in an isolated OS thread with zero shared memory.
- **Browser Context Level:** Each test creates a new `BrowserContext`. Cookies, local storage, and session caches are entirely distinct per test.
- **Backend Data Level:** 
  - Each cart test generates a unique `cart_id` via API.
  - User registration tests append monotonic high-resolution timestamps to usernames and emails.
  - Read-only catalog tests do not mutate product prices or stock.

### 7.2 Parallel Execution Guardrails
To prevent contention against the shared public demo backend:
- Local runs: 2 to 4 parallel workers.
- CI runs: 2 parallel workers (avoids triggering Cloudflare rate limiting or anti-bot defense).
- Fully parallel execution enabled (`fullyParallel: true`) with independent test data per worker.

### 7.3 Failure Classification Strategy
When a failure occurs, the framework logs diagnostic metadata categorizing the defect:
1. **Product Defect:** Assertion failure where application state deviates from business rules (e.g. incorrect cart total or 500 Internal Server Error).
2. **Automation Defect:** Selector drift or locator timeout due to framework code defect.
3. **Environment / Infra Defect:** Connection reset, 502 Bad Gateway, or Cloudflare challenge.
4. **Test Data Contention:** Resource lock or unexpected out-of-stock state caused by third-party public users.

---

## 8. Cross-Browser Coverage Matrix

To maximize coverage while managing CI execution costs, browser targets are assigned deliberately:

| Test Layer | Chromium | Firefox | WebKit | Mobile Viewport |
|---|:---:|:---:|:---:|:---:|
| **Smoke Suite (P0)** | Full Run | - | - | - |
| **Critical Customer Journeys (E2E)** | Full Run | Full Run | Full Run | Pixel 5 Emulation |
| **Cart & Checkout Wizard** | Full Run | Full Run | Full Run | - |
| **Catalog & Filter UI** | Full Run | Selected P0 | Selected P0 | - |
| **API Contract Suite** | Headless HTTP (Browser Independent) | - | - | - |

---

## 9. Diagnostics, Artifacts & Reporting

Failure diagnostics must provide immediate root-cause attribution without rerunning tests locally:
- **Playwright HTML Reporter:** Interactive report with step-by-step timeline, action logs, screenshots, and visual diffs.
- **Playwright Traces (`on: 'retain-on-failure'`):** Complete time-travel debugging recording DOM snapshots, network requests, console logs, and action timings.
- **JUnit XML Reporter:** Machine-readable test results for CI/CD test result summaries and build annotations.
- **Console & Network Capture:** Automatic capture of failed HTTP responses (`status >= 400`) and browser console errors.

---

## 10. Repository Structure Proposal

The physical file layout strictly mirrors our architectural separation of concerns:

```text
toolshop-e2e-automation/
├── .github/
│   └── workflows/
│       ├── pull-request.yml           # Fast PR gate (lint, typecheck, smoke)
│       ├── regression.yml             # Full regression suite across browsers
│       └── scheduled.yml              # Nightly health monitoring
├── config/
│   ├── environments.ts                # Environment configurations (prod, with-bugs, local)
│   └── playwright.base.ts             # Shared Playwright base configuration
├── src/
│   ├── api/
│   │   ├── clients/                   # Typed HTTP client wrappers
│   │   ├── services/                  # Domain API services (AuthService, CartService, InvoiceService)
│   │   └── schemas/                   # Zod/TypeScript response contract schemas
│   ├── pages/
│   │   ├── components/                # Reusable UI fragments (Header, Navbar, ProductCard, AddressForm)
│   │   └── page-objects/              # View objects (HomePage, ProductDetailsPage, CheckoutPage, LoginPage)
│   ├── fixtures/                      # Custom Playwright fixtures (test, authenticatedTest, apiContext)
│   ├── factories/                     # Deterministic test data generators (CustomerFactory, AddressFactory)
│   ├── assertions/                    # Custom web-first domain assertions
│   ├── utilities/                     # Synchronization, polling, and formatting helpers
│   └── types/                         # Shared TypeScript domain interfaces
├── tests/
│   ├── e2e/                           # End-to-end customer purchasing journeys
│   │   ├── smoke/                     # Critical path smoke checks
│   │   ├── discovery/                 # Catalog, search, filtering
│   │   ├── cart/                      # Cart operations, quantity updates, isolation
│   │   ├── checkout/                  # Guest and authenticated checkout wizards
│   │   └── account/                   # Account management, profile, invoices
│   ├── api/                           # Independent backend contract tests
│   │   ├── products/                  # Catalog endpoint contracts
│   │   ├── auth/                      # Login, token lifecycle, 401/403 security tests
│   │   ├── cart/                      # Cart REST contracts and validation
│   │   └── invoices/                  # Invoice retrieval, PDF download status
│   └── integration/                   # Cross-layer consistency tests (UI + API)
│       ├── cart-sync.spec.ts          # UI cart actions verified via API
│       └── checkout-invoice.spec.ts   # UI checkout verified via backend invoice
├── python-tools/
│   ├── pdf-validation/                # Offline PDF extraction and assertion tool
│   │   ├── validate_invoice.py        # CLI PDF inspector
│   │   └── requirements.txt           # pypdf, reportlab
│   └── openapi-audit/                 # OpenAPI specification audit tool
├── docs/                              # Project engineering documentation
│   ├── application-analysis.md        # Phase 0 application analysis
│   ├── architecture.md                # Phase 1 architectural blueprint
│   ├── test-matrix.md                 # Scenario traceability matrix
│   ├── reliability.md                 # Flakiness and retry policy
│   └── ci-cd.md                       # CI/CD deployment guide
├── artifacts/                         # Local test results, traces, and downloaded PDFs
├── .env.example                       # Documented environment variables
├── .gitignore                         # Standard Node & Python git ignore rules
├── package.json                       # Node dependencies and npm run scripts
├── playwright.config.ts               # Primary Playwright test runner configuration
├── tsconfig.json                      # Strict TypeScript compiler options
└── README.md                          # Repository engineering manual
```

---

## 11. Architectural Decisions Summary (ADR Table)

| ID | Topic | Decision | Justification |
|---|---|---|---|
| **ADR-001** | Primary Language | TypeScript | Native Playwright integration, compile-time type safety, frictionless sharing of data types across UI and API layers. |
| **ADR-002** | Secondary Language | Python 3 | Specialized offline binary inspection (PDF stream parsing via `pypdf`) where Python is vastly superior to Node.js. |
| **ADR-003** | UI Locator Strategy | `data-test` attributes | Decouples tests from CSS styling or fragile DOM nesting. Application provides complete `data-test` coverage. |
| **ADR-004** | Cart Isolation | Dedicated cart per test | Prevents race conditions and cross-test contamination in parallel execution. |
| **ADR-005** | Auth Token Handling | Dynamic test-scoped tokens | Backend JWT tokens expire in 300 seconds. Test fixtures generate fresh sessions on demand. |
| **ADR-006** | Flakiness Policy | 0 retries local / 1 retry CI | Prevents masking defects; ensures timing issues are surfaced and fixed systematically. |
| **ADR-007** | Address Strategy | Pre-validated pairs | Satisfies backend `AddressMatchesCountry` validator without triggering 422 errors. |
| **ADR-008** | Teardown Strategy | Public API cart deletion | Guarantees test hygiene using `DELETE /carts/{id}` (HTTP 204) without needing admin privileges. |

---

**Phase 1 Status: COMPLETE.** Ready for Phase 2 (Repository Structure and Implementation Plan).
