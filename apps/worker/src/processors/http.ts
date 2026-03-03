import type { Job } from "bullmq";
import { assertSafeUrl } from "./ssrf";
import { validateHeaders } from "./validate-headers";

export interface CronJobPayload {
  cronJobId: string;
  workspaceId: string;
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutSeconds: number;
}

/** Maximum timeout a job can use (seconds). */
const MAX_TIMEOUT_SECONDS = 120;

/** Allowed HTTP methods. */
const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]);

/**
 * HTTP processor — fetches the configured URL for a cron job.
 *
 * SEC-001: SSRF protection — blocks private IPs and metadata endpoints.
 * SEC-005: Header injection — validates header names and values.
 */
export async function httpProcessor(job: Job<CronJobPayload>) {
  const { cronJobId, url, method, headers, body, timeoutSeconds } = job.data;

  // SEC-001: SSRF protection
  const ssrfCheck = await assertSafeUrl(url);
  if (!ssrfCheck.ok) {
    throw new Error(`SSRF blocked: ${ssrfCheck.reason}`);
  }

  // Validate HTTP method
  const upperMethod = method.toUpperCase();
  if (!ALLOWED_METHODS.has(upperMethod)) {
    throw new Error(`Disallowed HTTP method: ${method}`);
  }

  // SEC-005: Header injection protection
  const headerCheck = validateHeaders(headers);
  if (!headerCheck.ok) {
    throw new Error(`Invalid headers: ${headerCheck.reason}`);
  }

  // Cap timeout
  const effectiveTimeout = Math.min(timeoutSeconds, MAX_TIMEOUT_SECONDS);

  console.log(`Executing job ${cronJobId}: ${upperMethod} ${url}`);

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    effectiveTimeout * 1000
  );

  const startedAt = Date.now();

  try {
    const response = await fetch(url, {
      method: upperMethod,
      headers: {
        "User-Agent": "CronKit/1.0",
        ...(headers ?? {}),
      },
      body: body ?? undefined,
      signal: controller.signal,
      redirect: "follow",
    });

    const durationMs = Date.now() - startedAt;
    const responseBody = await response.text().catch(() => "");

    console.log(
      `Job ${cronJobId} completed — ${response.status} in ${durationMs}ms`
    );

    return {
      statusCode: response.status,
      durationMs,
      responseBody: responseBody.slice(0, 10_000), // cap at 10KB
      success: response.ok,
    };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const errorMessage =
      err instanceof Error ? err.message : "Unknown error";

    console.error(`Job ${cronJobId} failed in ${durationMs}ms:`, errorMessage);

    throw new Error(`HTTP request failed: ${errorMessage}`);
  } finally {
    clearTimeout(timeout);
  }
}
