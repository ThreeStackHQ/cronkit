import type { Job } from "bullmq";

export interface CronJobPayload {
  cronJobId: string;
  workspaceId: string;
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutSeconds: number;
}

/**
 * HTTP processor — fetches the configured URL for a cron job.
 * Records execution result back to the database.
 */
export async function httpProcessor(job: Job<CronJobPayload>) {
  const { cronJobId, url, method, headers, body, timeoutSeconds } = job.data;

  console.log(`⏳ Executing job ${cronJobId}: ${method} ${url}`);

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    timeoutSeconds * 1000
  );

  const startedAt = Date.now();

  try {
    const response = await fetch(url, {
      method,
      headers: {
        "User-Agent": "CronKit/1.0",
        "Content-Type": "application/json",
        ...(headers ?? {}),
      },
      body: body ?? undefined,
      signal: controller.signal,
    });

    const durationMs = Date.now() - startedAt;
    const responseBody = await response.text().catch(() => "");

    console.log(
      `✅ Job ${cronJobId} — ${response.status} in ${durationMs}ms`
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

    console.error(`❌ Job ${cronJobId} failed in ${durationMs}ms:`, errorMessage);

    throw new Error(`HTTP request failed: ${errorMessage}`);
  } finally {
    clearTimeout(timeout);
  }
}
