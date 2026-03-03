import type { Job } from "bullmq";
import { Queue } from "bullmq";
import { request } from "undici";
import { getDb, cronJobs, executions, eq, sql } from "@cronkit/db";
import { sendFailureAlert } from "../alerts";

export interface CronJobPayload {
  cronJobId: string;
  isManual?: boolean;
  attemptNumber?: number;
}

const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAYS = [1000, 8000, 64000];

let _retryQueue: Queue | null = null;

function getRetryQueue(): Queue {
  if (!_retryQueue) {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) throw new Error("REDIS_URL is required");
    const url = new URL(redisUrl);
    _retryQueue = new Queue("cronkit-retry", {
      connection: {
        host: url.hostname,
        port: parseInt(url.port || "6379", 10),
        password: url.password || undefined,
      },
    });
  }
  return _retryQueue;
}

async function scheduleRetry(cronJobId: string, attemptNumber: number): Promise<void> {
  if (attemptNumber >= MAX_RETRY_ATTEMPTS) return;

  const delay = RETRY_DELAYS[attemptNumber] ?? RETRY_DELAYS[RETRY_DELAYS.length - 1]!;
  const queue = getRetryQueue();
  await queue.add(
    `retry-${cronJobId}`,
    {
      cronJobId,
      attemptNumber: attemptNumber + 1,
    },
    { delay },
  );
}

export async function executorProcessor(job: Job<CronJobPayload>): Promise<void> {
  const db = getDb();
  const { cronJobId, isManual = false, attemptNumber = 1 } = job.data;

  const cronJob = await db.query.cronJobs.findFirst({
    where: eq(cronJobs.id, cronJobId),
  });

  if (!cronJob) {
    console.error(`Job ${cronJobId} not found in database`);
    return;
  }

  if (cronJob.isPaused && !isManual) {
    console.log(`Job ${cronJobId} is paused, skipping`);
    return;
  }

  const executionId = crypto.randomUUID();

  await db.insert(executions).values({
    id: executionId,
    cronJobId,
    status: "running",
    isManual,
    attemptNumber,
    triggeredAt: new Date(),
  });

  const startedAt = Date.now();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      cronJob.timeoutMs,
    );

    const headers: Record<string, string> = {
      "User-Agent": "CronKit/1.0",
      ...(cronJob.headers ?? {}),
    };

    const { statusCode, body } = await request(cronJob.url, {
      method: cronJob.method,
      headers,
      body: cronJob.body ?? undefined,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const durationMs = Date.now() - startedAt;
    const responseText = await body.text();
    const truncated = responseText.slice(0, 10_000);

    const isSuccess = statusCode >= 200 && statusCode < 300;

    await db
      .update(executions)
      .set({
        status: isSuccess ? "success" : "failure",
        httpStatus: statusCode,
        responseBodyTruncated: truncated,
        durationMs,
      })
      .where(eq(executions.id, executionId));

    if (isSuccess) {
      await db
        .update(cronJobs)
        .set({
          consecutiveFailures: 0,
          lastRunAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(cronJobs.id, cronJobId));

      console.log(`Job ${cronJobId} succeeded: ${statusCode} in ${durationMs}ms`);
    } else {
      await db
        .update(cronJobs)
        .set({
          consecutiveFailures: sql`${cronJobs.consecutiveFailures} + 1`,
          lastRunAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(cronJobs.id, cronJobId));

      console.error(`Job ${cronJobId} failed: HTTP ${statusCode} in ${durationMs}ms`);

      await scheduleRetry(cronJobId, attemptNumber);
      await sendFailureAlert(cronJobId);
    }
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const errorMessage = err instanceof Error ? err.message : "Unknown error";

    await db
      .update(executions)
      .set({
        status: "failure",
        durationMs,
        error: errorMessage,
      })
      .where(eq(executions.id, executionId));

    await db
      .update(cronJobs)
      .set({
        consecutiveFailures: sql`${cronJobs.consecutiveFailures} + 1`,
        lastRunAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(cronJobs.id, cronJobId));

    console.error(`Job ${cronJobId} failed in ${durationMs}ms: ${errorMessage}`);

    await scheduleRetry(cronJobId, attemptNumber);
    await sendFailureAlert(cronJobId);
  }
}
