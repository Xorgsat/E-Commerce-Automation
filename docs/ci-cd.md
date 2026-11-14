# Continuous Integration & Delivery (CI/CD) Architecture

## 1. Overview

The **Toolshop E2E Automation Engineering** system implements a tiered GitHub Actions CI/CD infrastructure designed to deliver fast developer feedback on pull requests while maintaining rigorous regression and cross-browser coverage on main branches and nightly schedules.

```mermaid
flowchart TD
    subgraph Trigger["Pipeline Triggers"]
        PR["Pull Request\n(Feature / Bugfix Branch)"]
        Push["Push to Main / Master\n(Merged Code)"]
        Cron["Scheduled Cron\n(02:00 UTC Daily)"]
        Manual["Manual Dispatch\n(Custom Environment)"]
    end

    subgraph Pipelines["GitHub Actions Workflows"]
        PR_WF["pull-request.yml\nFast PR Quality Gate\n- Typecheck (tsc)\n- API Contract Suite\n- Desktop & Mobile Smoke\n< 3 min runtime"]
        Reg_WF["regression.yml\nMain Branch Regression\n- Full E2E & API Matrix\n- 2 Parallel Workers\n- 30-day Artifact Retention\n< 10 min runtime"]
        Nightly_WF["scheduled.yml\nNightly Matrix Monitor\n- Matrix: Chromium, Firefox, WebKit\n- Off-peak Target Health Monitor"]
    end

    PR --> PR_WF
    Push --> Reg_WF
    Manual --> Reg_WF
    Cron --> Nightly_WF
```

---

## 2. Pipeline Workflows & Responsibilities

### 2.1 Fast PR Quality Gate (`.github/workflows/pull-request.yml`)
- **Trigger:** Every pull request opened or updated targeting `main`, `master`, or `develop`.
- **Concurrency Control:** `cancel-in-progress: true` guarantees that rapid successive pushes automatically abort obsolete runs, saving GitHub Actions minutes.
- **Scope:**
  - Strict TypeScript static type check (`npx tsc --noEmit`).
  - High-speed backend API contract validation (`tests/api/` via project `api`).
  - Core UI Smoke validation (`tests/e2e/smoke/` on `chromium` and responsive `mobile-chrome`).
- **Target SLA:** **< 3 minutes**.

### 2.2 Main Branch Regression (`.github/workflows/regression.yml`)
- **Trigger:** Merge to `main`/`master` or manual `workflow_dispatch`.
- **Scope:** Full execution of all 39+ tests across discovery, cart operations, multi-step checkout, authentication states, and integration suites.
- **Environment Selection:** Manual dispatch allows targeting `production` or `with-bugs` environments.
- **Artifact Retention:** 30-day retention for `artifacts/reports/html`, `artifacts/reports/junit/results.xml`, and failure traces.

### 2.3 Nightly Cross-Browser Monitor (`.github/workflows/scheduled.yml`)
- **Trigger:** Scheduled daily at `02:00 UTC` (off-peak).
- **Matrix Strategy:** Executes `chromium`, `firefox`, and `webkit` in parallel jobs with `fail-fast: false` to guarantee complete telemetry across all rendering engines.

---

## 3. Dependency & Browser Caching Strategy

To achieve sub-3-minute PR pipeline runs, the CI infrastructure implements multi-level caching:

1. **Node Package Cache:**
   - Handled via `actions/setup-node@v4` with `cache: 'npm'`, avoiding repeated network downloads of npm tarballs.
2. **Playwright Browser Binary Cache:**
   - In `regression.yml`, Playwright browser binaries located in `~/.cache/ms-playwright` are cached using `actions/cache@v4` keyed by the SHA-256 hash of `package-lock.json`:
   ```yaml
   - name: Cache Playwright Browser Binaries
     uses: actions/cache@v4
     id: playwright-cache
     with:
       path: ~/.cache/ms-playwright
       key: ${{ runner.os }}-playwright-${{ hashFiles('package-lock.json') }}
   ```

---

## 4. Environment Variables & Secret Governance

| Variable Name | Purpose | Recommended Storage |
|---|---|---|
| `CI` | Signals CI environment to Playwright (`retries: 1`, headless: true) | Injected by runner (`true`) |
| `APP_ENV` | Target environment preset (`production`, `with-bugs`, `local`) | Workflow environment variable |
| `BASE_URL` | Base URL override for Angular SPA | Workflow environment / Repository Secret |
| `API_BASE_URL` | Base URL override for Laravel REST API | Workflow environment / Repository Secret |
| `CI_WORKERS` | Strict worker concurrency limit (Standard: `2`) | Workflow environment variable |
| `TEST_USER_EMAIL` | Default shared test user email | GitHub Repository Secret |
| `TEST_USER_PASSWORD` | Default shared test user password | GitHub Repository Secret (Masked in logs) |

> [!CAUTION]
> Never hardcode administrator credentials in CI workflows. In accordance with the Project Charter, tests create isolated identities via `CustomerFactory` or consume unprivileged test identities.

---

## 5. Artifact Inspection & CI Triage Protocol

When a GitHub Actions run fails:
1. Navigate to the failed workflow run in the **Actions** tab of GitHub.
2. Scroll to the **Artifacts** section at the bottom of the summary page.
3. Download `pr-test-reports.zip` or `regression-test-reports.zip`.
4. Extract the archive locally and inspect the visual HTML report or trace:
   ```bash
   npx playwright show-report path/to/extracted/html
   npx playwright show-trace path/to/extracted/test-results/<test-dir>/trace.zip
   ```
