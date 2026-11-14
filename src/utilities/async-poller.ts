export interface PollingOptions {
  /** Maximum total duration in milliseconds before timing out */
  timeoutMs?: number;
  /** Initial polling interval in milliseconds */
  intervalMs?: number;
  /** Multiplier for exponential backoff (e.g. 1.5) */
  backoffMultiplier?: number;
  /** Upper cap for polling interval in milliseconds */
  maxIntervalMs?: number;
  /** Descriptive operation label for failure diagnostics */
  description?: string;
}

export class PollingTimeoutError extends Error {
  constructor(message: string, public readonly lastResult?: unknown) {
    super(message);
    this.name = 'PollingTimeoutError';
  }
}

/**
 * Deterministic asynchronous polling utility with configurable exponential backoff.
 * Replaces non-deterministic sleeps with explicit condition polling and actionable diagnostics.
 */
export async function pollUntil<T>(
  action: () => Promise<T>,
  predicate: (result: T) => boolean | Promise<boolean>,
  options: PollingOptions = {}
): Promise<T> {
  const {
    timeoutMs = 30000,
    intervalMs = 500,
    backoffMultiplier = 1.2,
    maxIntervalMs = 3000,
    description = 'Asynchronous condition'
  } = options;

  const startTime = Date.now();
  let currentInterval = intervalMs;
  let attempt = 0;
  let lastResult: T | undefined;

  while (Date.now() - startTime < timeoutMs) {
    attempt++;
    try {
      lastResult = await action();
      const satisfied = await predicate(lastResult);
      if (satisfied) {
        return lastResult;
      }
    } catch (error) {
      // Allow transient errors during polling attempts until timeout
      lastResult = error as unknown as T;
    }

    const elapsed = Date.now() - startTime;
    const remainingTime = timeoutMs - elapsed;
    if (remainingTime <= 0) {
      break;
    }

    const sleepDuration = Math.min(currentInterval, remainingTime);
    await new Promise((resolve) => setTimeout(resolve, sleepDuration));

    currentInterval = Math.min(currentInterval * backoffMultiplier, maxIntervalMs);
  }

  const totalDuration = Date.now() - startTime;
  throw new PollingTimeoutError(
    `[Polling Timeout] ${description} was not satisfied within ${totalDuration}ms across ${attempt} attempts. ` +
    `Last evaluated result: ${JSON.stringify(lastResult)}`,
    lastResult
  );
}
