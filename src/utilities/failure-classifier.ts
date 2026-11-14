export enum FailureCategory {
  PRODUCT_DEFECT = 'PRODUCT_DEFECT',
  AUTOMATION_DEFECT = 'AUTOMATION_DEFECT',
  ENVIRONMENT_FLAKE = 'ENVIRONMENT_FLAKE',
  TIMEOUT_RATE_LIMIT = 'TIMEOUT_RATE_LIMIT',
  UNKNOWN = 'UNKNOWN'
}

export interface ClassificationResult {
  category: FailureCategory;
  reason: string;
  recommendedAction: string;
  confidence: number;
}

/**
 * Senior SDET Diagnostic Failure Classifier.
 * Analyzes Playwright error signatures, HTTP status codes, and stack traces
 * to categorize failures, preventing flaky infrastructure/timing issues
 * from being misdiagnosed as product regressions.
 */
export class FailureClassifier {
  static classify(error: Error | string | undefined | null, httpStatus?: number): ClassificationResult {
    if (!error && !httpStatus) {
      return {
        category: FailureCategory.UNKNOWN,
        reason: 'No error or HTTP status provided',
        recommendedAction: 'Inspect full execution logs and video artifacts.',
        confidence: 0.1
      };
    }

    const message = typeof error === 'string' ? error : (error?.message || '');
    const stack = typeof error === 'object' && error?.stack ? error.stack : '';
    const fullText = `${message}\n${stack}`.toLowerCase();

    // 1. Gateway and Network Transport Faults -> Infrastructure Flake
    if (
      httpStatus === 502 ||
      httpStatus === 503 ||
      httpStatus === 504 ||
      fullText.includes('econnreset') ||
      fullText.includes('etimedout') ||
      fullText.includes('enotfound') ||
      fullText.includes('net::err_connection') ||
      fullText.includes('socket hang up')
    ) {
      return {
        category: FailureCategory.ENVIRONMENT_FLAKE,
        reason: 'Transient network transport fault or gateway disconnection.',
        recommendedAction: 'Verify public environment availability; execute deliberate retry after backoff.',
        confidence: 0.9
      };
    }

    // 2. HTTP 429 Too Many Requests or Cloudflare Anti-Bot -> Rate Limit
    if (httpStatus === 429 || fullText.includes('too many requests') || fullText.includes('rate limit')) {
      return {
        category: FailureCategory.TIMEOUT_RATE_LIMIT,
        reason: 'HTTP 429 Rate Limiting triggered on public demo host.',
        recommendedAction: 'Reduce worker concurrency (--workers=1 or 2) and introduce backoff.',
        confidence: 0.95
      };
    }

    // 3. HTTP 5xx Server Errors (excluding gateway faults) -> Product Backend Defect
    if (httpStatus && httpStatus >= 500 && httpStatus < 600) {
      return {
        category: FailureCategory.PRODUCT_DEFECT,
        reason: `Server returned HTTP ${httpStatus} Internal Server Error.`,
        recommendedAction: 'Log defect report with backend engineering team; inspect server Laravel logs.',
        confidence: 0.95
      };
    }

    // 4. Assertion Failures on Business Expectations -> Product Defect
    if (
      fullText.includes('expect(received).tobe(') ||
      fullText.includes('expect(received).toequal(') ||
      fullText.includes('expect(received).tocontain(') ||
      fullText.includes('expect(received).tobegreaterthan')
    ) {
      return {
        category: FailureCategory.PRODUCT_DEFECT,
        reason: 'Business expectation assertion failure (received value diverged from requirement).',
        recommendedAction: 'Verify acceptance criteria; inspect attached screenshot/trace to confirm product defect.',
        confidence: 0.85
      };
    }

    // 5. Navigation or Operation Timeouts -> Concurrency Saturation
    if (
      fullText.includes('navigationtimeout') ||
      (fullText.includes('page.goto') && fullText.includes('timeout'))
    ) {
      return {
        category: FailureCategory.TIMEOUT_RATE_LIMIT,
        reason: 'Page navigation exceeded timeout threshold due to network latency or worker saturation.',
        recommendedAction: 'Increase navigationTimeout in playwright.config.ts or decrease worker count.',
        confidence: 0.8
      };
    }

    // 6. Missing Selectors or Type Errors -> Automation Defect
    if (
      fullText.includes('waiting for locator') ||
      fullText.includes('element is not visible') ||
      fullText.includes('element is not enabled') ||
      fullText.includes('typeerror:') ||
      fullText.includes('referenceerror:')
    ) {
      return {
        category: FailureCategory.AUTOMATION_DEFECT,
        reason: 'Automation locator mismatch, unhandled DOM state, or code implementation flaw.',
        recommendedAction: 'Inspect DOM tree changes in trace.zip; update Page Object selector or wait condition.',
        confidence: 0.85
      };
    }

    return {
      category: FailureCategory.UNKNOWN,
      reason: `Unclassified failure signature: ${message.substring(0, 120)}...`,
      recommendedAction: 'Perform manual root-cause analysis using artifacts/test-results trace.zip.',
      confidence: 0.3
    };
  }
}
