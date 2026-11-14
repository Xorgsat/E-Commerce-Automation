import { test, expect } from '@playwright/test';
import { FailureClassifier, FailureCategory } from '@utilities/failure-classifier';

test.describe('FailureClassifier Unit Verification @unit', () => {

  test('Classifies 500 server error as PRODUCT_DEFECT', () => {
    const res = FailureClassifier.classify('Internal server failure', 500);
    expect(res.category).toBe(FailureCategory.PRODUCT_DEFECT);
    expect(res.confidence).toBeGreaterThanOrEqual(0.9);
  });

  test('Classifies 429 status code as TIMEOUT_RATE_LIMIT', () => {
    const res = FailureClassifier.classify(null, 429);
    expect(res.category).toBe(FailureCategory.TIMEOUT_RATE_LIMIT);
  });

  test('Classifies ECONNRESET and 503 as ENVIRONMENT_FLAKE', () => {
    const res = FailureClassifier.classify(new Error('read ECONNRESET'), 503);
    expect(res.category).toBe(FailureCategory.ENVIRONMENT_FLAKE);
  });

  test('Classifies expect assertion mismatch as PRODUCT_DEFECT', () => {
    const err = new Error('Error: expect(received).toBe(expected)\nExpected: 42.45\nReceived: 14.15');
    const res = FailureClassifier.classify(err);
    expect(res.category).toBe(FailureCategory.PRODUCT_DEFECT);
  });

  test('Classifies missing element locator timeout as AUTOMATION_DEFECT', () => {
    const err = new Error("TimeoutError: locator.click: Timeout 15000ms exceeded.\nCall log: waiting for locator('[data-test=\"finish\"]')");
    const res = FailureClassifier.classify(err);
    expect(res.category).toBe(FailureCategory.AUTOMATION_DEFECT);
  });

  test('Handles undefined gracefully with UNKNOWN category', () => {
    const res = FailureClassifier.classify(null);
    expect(res.category).toBe(FailureCategory.UNKNOWN);
  });
});
