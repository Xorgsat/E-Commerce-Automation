# Test Automation Reliability, Parallelism & Flakiness Management

## 1. Executive Summary

In enterprise software engineering, an automated test suite that produces false positives or intermittent failures degrades engineering velocity and erodes developer trust. 

This document defines the reliability engineering standards, concurrency boundaries, failure classification taxonomy, and quarantine workflows for the **Toolshop E2E Automation Engineering** system.

---

## 2. Senior SDET Flakiness Philosophy: Diagnostics Over Retries

A common anti-pattern in junior test automation is the indiscriminate application of high retry counts (`retries: 3` or `retries: 5`) to mask timing bugs, race conditions, or unhandled asynchronous states.

### Core Principles

1. **Retries Must Never Conceal Defects:**
   - A test that fails 20% of the time is not 80% passing—it is broken.
   - Retries exist solely to protect CI/CD deployment pipelines from uncontrollable, transient transport-layer disruptions (e.g. AWS NAT gateway hiccups or Cloudflare TLS handshakes).
2. **Local Execution Has Zero Retries (`retries: 0`):**
   - Locally, developers and SDETs must see failures immediately without delay.
3. **CI Has Exactly One Deliberate Retry (`retries: 1`):**
   - In CI environments, tests are afforded at most 1 retry.
   - Any test that passes on retry is flagged as **FLAKY** in test reporting, and triggers automated trace/video artifact capture (`trace: 'retain-on-failure'`).

---

## 3. Concurrency & Parallel Execution Safety

### 3.1 Target Architecture Constraints
The application under test (`practicesoftwaretesting.com`) is hosted in a shared environment behind Cloudflare CDN and anti-bot rate limiters, connecting to a Laravel 13 MySQL backend that automatically re-seeds every 30–60 minutes.

### 3.2 Concurrency Benchmark & Safe Operating Limits

| Concurrency Level | Local Machine | CI/CD Runner | Observed Impact & Stability |
|---|---|---|---|
| **1 Worker (`--workers=1`)** | Recommended for single-step debugging | Fallback for rate-limited runs | 100% deterministic; zero Cloudflare throttling. |
| **2 Workers (`--workers=2`)** | **Default standard** | **Default standard** | **Optimal throughput-to-safety ratio**. 39 tests complete in ~8 minutes without rate-limiting. |
| **3 Workers (`--workers=3`)** | Risky on shared target | Not recommended | Triggers intermittent Cloudflare navigation delays (15s+) and session throttling. |
| **4+ Workers (`--workers=4+`)** | Prohibited against hosted demo | Prohibited | Violates Black-Box Testing Charter Section 2.5; risk of IP throttling and 429 status codes. |

> [!IMPORTANT]
> When executing against local containerized environments (Docker Compose on `localhost:4200`), concurrency may safely scale to `workers: 4` or `workers: 8` because external Cloudflare rate-limiters are bypassed.

### 3.3 Test Isolation Architecture

Every test adheres to strict isolation boundaries:
1. **Context Isolation:** Each test spawns a fresh `BrowserContext`, guaranteeing that cookies, cache, `localStorage`, and `sessionStorage` are destroyed between tests.
2. **Dynamic Identity Generation:** Checkout and registration tests never share credentials; `CustomerFactory` generates unique user identities with ISO dates and high-entropy passwords (`TS!9x${Date.now()}...#kL`).
3. **Public Cart Teardown (`LifecycleManager`):** Ephemeral cart ULIDs created during testing are tracked and deleted via `DELETE /carts/{cartId}` (HTTP 204) during fixture teardown.

---

## 4. Failure Classification Taxonomy

To prevent miscommunication between QA, SDET, and Product teams, all test failures are categorized into four standardized failure modes via [`FailureClassifier`](file:///Users/satyam/Documents/E-com/src/utilities/failure-classifier.ts):

```mermaid
flowchart TD
    Failure[Test Execution Failure] --> CheckHTTP{HTTP Status Code?}
    CheckHTTP -->|500-599| ProductDefect["PRODUCT_DEFECT\n(Backend Exception)"]
    CheckHTTP -->|429| RateLimit["TIMEOUT_RATE_LIMIT\n(Throttled by Target)"]
    CheckHTTP -->|502, 503, 504| InfraFlake["ENVIRONMENT_FLAKE\n(Gateway / Transport)"]
    CheckHTTP -->|200 / None| CheckError{Error Signature?}
    CheckError -->|expect assertion mismatch| ProductDefect2["PRODUCT_DEFECT\n(Business Logic Regression)"]
    CheckError -->|navigationTimeout| RateLimit2["TIMEOUT_RATE_LIMIT\n(Worker Latency Saturation)"]
    CheckError -->|missing selector / type error| AutoDefect["AUTOMATION_DEFECT\n(POM / Wait Condition Bug)"]
    CheckError -->|ECONNRESET / socket hang up| InfraFlake2["ENVIRONMENT_FLAKE\n(Network Drop)"]
```

### Taxonomy Definitions

| Category | Description | Root Cause Examples | Responsibility |
|---|---|---|---|
| **`PRODUCT_DEFECT`** | Application under test diverged from expected functional behavior or returned a server crash. | Math calculation mismatch on cart; 500 Internal Server Error; broken redirect. | Product Developers / Core Engineering. |
| **`AUTOMATION_DEFECT`** | Test framework implementation error, obsolete locator, or unhandled DOM race condition. | `waiting for locator [data-test="xyz"]`; `TypeError: undefined is not a function`. | SDET / Test Automation Team. |
| **`ENVIRONMENT_FLAKE`** | Transient infrastructure, DNS, or network transport interruption outside application logic. | `ECONNRESET`; HTTP 502/503 Bad Gateway; sudden socket termination. | DevOps / Cloud Infrastructure. |
| **`TIMEOUT_RATE_LIMIT`** | Execution timed out due to target saturation or rate-limiting filters. | HTTP 429 Too Many Requests; navigation exceeding 30000ms under parallel load. | SDET Concurrency Tuning / CI Configuration. |

---

## 5. Flakiness Quarantine Workflow (3-Tier SLA)

When a test exhibits intermittent failure, it must not be casually deleted or left failing in main branch CI. The following protocol must be executed:

```mermaid
sequenceDiagram
    autonumber
    actor SDET as Senior SDET
    participant Suite as Active Test Suite
    participant Quaran as Quarantine Tag (@quarantine)
    participant Jira as Engineering Backlog
    
    SDET->>Suite: Identifies test failing intermittently (>1 failure in 20 runs)
    SDET->>Suite: Removes from blocking CI run by tagging '@quarantine'
    SDET->>Jira: Files P1 Flake Remediation Ticket with trace.zip
    SDET->>Quaran: Test executes in isolated non-blocking quarantine pipeline
    Note over SDET,Quaran: Max Quarantine Duration: 5 Business Days
    SDET->>Suite: Root cause resolved (refactored wait condition or fixed app race)
    SDET->>Suite: Re-qualified via 20 consecutive passes in CI
    SDET->>Suite: Re-integrated into core blocking regression suite
```

### Quarantine Policy Rules:
1. **Max Lifetime:** No test may reside in `@quarantine` for more than **5 business days**.
2. **Audit Requirement:** Every quarantined test must reference an active tracking ticket in its `test.describe` or comment.
3. **Re-Qualification Standard:** A quarantined test must pass **20 consecutive runs** under `--workers=2` before being restored to blocking CI.

---

## 6. Diagnostic Triage Checklist for On-Call SDETs

When diagnosing a test failure in CI:
- [ ] **Check JUnit Artifact:** Open `artifacts/reports/junit/results.xml` to identify the failing scenario ID.
- [ ] **Open Playwright Trace:** Run `npx playwright show-trace artifacts/test-results/<test-dir>/trace.zip`.
- [ ] **Inspect Network Calls:** Check the Network tab in the trace viewer for HTTP 429 or 5xx responses.
- [ ] **Examine DOM Snapshots:** Scrub through the timeline filmstrip to determine whether the element was disabled, covered by a modal/toast, or un-rendered.
- [ ] **Classify with `FailureClassifier`:** Run the error signature through the classification utility to determine whether a defect ticket or automation bug must be logged.
