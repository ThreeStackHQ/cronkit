import { Queue } from "bullmq";
import type { ConnectionOptions } from "bullmq";

const EXECUTOR_QUEUE = "cronkit-executor";
const RETRY_QUEUE = "cronkit-retry";

function getRedisConnection(): ConnectionOptions {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error("REDIS_URL environment variable is required");
  }
  const url = new URL(redisUrl);
  return {
    host: url.hostname,
    port: parseInt(url.port || "6379", 10),
    password: url.password || undefined,
  };
}

let _executorQueue: Queue | null = null;
let _retryQueue: Queue | null = null;

function getExecutorQueue(): Queue {
  if (!_executorQueue) {
    _executorQueue = new Queue(EXECUTOR_QUEUE, {
      connection: getRedisConnection(),
    });
  }
  return _executorQueue;
}

function getRetryQueue(): Queue {
  if (!_retryQueue) {
    _retryQueue = new Queue(RETRY_QUEUE, {
      connection: getRedisConnection(),
    });
  }
  return _retryQueue;
}

export async function addCronJob(
  id: string,
  cronExpression: string,
  timezone: string,
): Promise<void> {
  const queue = getExecutorQueue();
  await queue.upsertJobScheduler(
    `cron-${id}`,
    {
      pattern: cronExpression,
      tz: timezone,
    },
    {
      name: `cron-${id}`,
      data: { cronJobId: id },
    },
  );
}

export async function removeCronJob(id: string): Promise<void> {
  const queue = getExecutorQueue();
  await queue.removeJobScheduler(`cron-${id}`);
}

export async function pauseJob(id: string): Promise<void> {
  await removeCronJob(id);
}

export async function resumeJob(
  id: string,
  cronExpression: string,
  timezone: string,
): Promise<void> {
  await addCronJob(id, cronExpression, timezone);
}

export async function triggerManualRun(cronJobId: string): Promise<void> {
  const queue = getExecutorQueue();
  await queue.add(`manual-${cronJobId}`, {
    cronJobId,
    isManual: true,
  });
}

export async function addRetryJob(
  cronJobId: string,
  attemptNumber: number,
): Promise<void> {
  const delays = [1000, 8000, 64000];
  const delay = delays[attemptNumber - 1] ?? delays[delays.length - 1];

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
