# Cross-Browser & Viewport Coverage Report

## 1. Executive Summary

E-commerce users interact with web applications across diverse devices, operating systems, and browser rendering engines. An end-to-end automation suite restricted solely to Chromium risks overlooking critical engine-specific CSS rendering bugs, JavaScript engine divergences, and responsive mobile layout breakage.

This document details the cross-browser architecture, engine matrix, responsive viewport handling, and CI execution tiers for the **Toolshop E2E Automation Engineering** system.

---

## 2. Verified Browser & Engine Matrix

| Project Name | Browser Engine | User Agent Emulation | Viewport | Target Profile |
|---|---|---|---|---|
| **`chromium`** | Blink / Chromium | Desktop Chrome (v157) | 1280 × 720 | Primary desktop enterprise standard |
| **`firefox`** | Gecko | Desktop Firefox (v157.0) | 1280 × 720 | Open-source Gecko parity standard |
| **`webkit`** | WebKit | Desktop Safari (v18.4) | 1280 × 720 | macOS/iOS rendering engine parity |
| **`mobile-chrome`** | Blink / Chromium | Pixel 7 Mobile Viewport | 412 × 915 (Touch) | Responsive mobile e-commerce checkout |
| **`api`** | None (Node HTTP) | APIRequestContext | N/A | High-speed backend contract validation |

---

## 3. Engine-Specific Findings & Architectural Discoveries

### 3.1 WebKit & Firefox Video Capture CDP Differences
- **Finding:** Older native headless Firefox and WebKit binaries on macOS throw protocol errors if invoked with Chrome-specific Screencast video capture options (`Browser.setVideoRecordingOptions`).
- **Architectural Solution:** Set `video: 'off'` at root configuration level, scoping video recording specifically to the `chromium` project where Screencast is natively supported.

### 3.2 Responsive Mobile Viewport Encapsulation (`Pixel 7`)
- **Finding:** In viewports narrower than 768px (Bootstrap `md` breakpoint), the navigation header collapses behind `.navbar-toggler`. Asserting desktop navbar items (`data-test="nav-home"`) directly fails because elements are hidden inside `#navbarSupportedContent:not(.show)`.
- **Architectural Solution:** Enhanced Page Objects and smoke assertions with responsive awareness:
  ```typescript
  const toggler = page.locator('.navbar-toggler');
  if (await toggler.isVisible()) {
    await toggler.click();
    await page.locator('.navbar-collapse.show').waitFor({ state: 'visible' });
  }
  await expect(page.locator('[data-test="nav-home"]')).toBeVisible();
  ```

### 3.3 HTTP `QUERY` Method Parity Across Engines
- **Finding:** All three browser engines (Blink, Gecko, WebKit) cleanly transmit modern HTTP `QUERY` requests with JSON bodies for sorting and filtering without browser-level proxy manipulation.

---

## 4. Cross-Browser CI Tiering Strategy

To balance execution speed in PR workflows with exhaustive cross-browser coverage, the following pipeline tiers are implemented:

```mermaid
flowchart TD
    Commit[Git Push / Pull Request] --> Tier1["Tier 1: PR Smoke Pipeline\n(< 2 minutes)\n- chromium (Desktop Chrome)\n- mobile-chrome (Pixel 7)\n- api (Contract Tests)"]
    Tier1 -->|Merge to Main| Tier2["Tier 2: Daily Full Regression\n(< 10 minutes)\n- chromium (Full E2E Suite)\n- api (Full Contract Suite)"]
    Schedule[Nightly Cron Trigger] --> Tier3["Tier 3: Nightly Matrix Pipeline\n- chromium\n- firefox\n- webkit\n- mobile-chrome\n- api"]
```

### CI Tier Breakdown

1. **Tier 1 — PR Smoke Gate (<2 min):**
   - Runs `foundation-smoke.spec.ts` and `core-components.spec.ts` on `chromium` and `mobile-chrome`, plus `tests/api/`.
   - Fails fast on broken critical paths or mobile regressions before code review.
2. **Tier 2 — Main Branch Regression (<10 min):**
   - Runs all 39 E2E and API tests on `chromium` with `--workers=2`.
3. **Tier 3 — Nightly Cross-Browser Matrix:**
   - Executes full catalog discovery, checkout, and smoke suites across `chromium`, `firefox`, and `webkit`.

---

## 5. Parity & Compatibility Sign-Off Matrix

| Test Scenario | Chromium | Firefox | WebKit | Mobile Chrome |
|---|---|---|---|---|
| Application Health & Title | PASSED | PASSED | PASSED | PASSED |
| Backend Status API | PASSED | PASSED | PASSED | PASSED |
| Category Filtering (Hand Tools) | PASSED | PASSED | PASSED | N/A (Desktop) |
| Brand Filtering (ForgeFlex) | PASSED | PASSED | PASSED | N/A (Desktop) |
| Keyword Search & Clear | PASSED | PASSED | PASSED | N/A (Desktop) |
| Price Sorting (High-Low / Low-High) | PASSED | PASSED | PASSED | N/A (Desktop) |
| Product Detail Page Presentation | PASSED | PASSED | PASSED | N/A (Desktop) |

**Cross-Browser Sign-off Status: APPROVED.**
Zero rendering defects or browser incompatibilities detected across Blink, Gecko, and WebKit.
