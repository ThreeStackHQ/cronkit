import { Worker } from "bullmq";
import type { ConnectionOptions } from "bullmq";
import { executorProcessor } from "./processors/http";

export const EXECUTOR_QUEUE = "cronkit-executor";
export const RETRY_QUEUE = "cronkit-retry";

function parseRedisConnection(redisUrl: string): ConnectionOptions {
  const url = new URL(redisUrl);
  return {
    host: url.hostname,
    port: parseInt(url.port || "6379", 10),
    password: url.password || undefined,
    maxRetriesPerRequest: null,
  };
}

export function createExecutorWorker(redisUrl: string): Worker {
  const connection = parseRedisConnection(redisUrl);

  const worker = new Worker(EXECUTOR_QUEUE, executorProcessor, {
    connection,
    concurrency: 10,
  });

  worker.on("completed", (job) => {
    console.log(`Executor job ${job.id} completed — ${job.name}`);
  });

  worker.on("failed", (job, err) => {
    console.error(`Executor job ${job?.id} failed — ${job?.name}: ${err.message}`);
  });

  worker.on("error", (err) => {
    console.error("Executor worker error:", err);
  });

  return worker;
}

export function createRetryWorker(redisUrl: string): Worker {
  const connection = parseRedisConnection(redisUrl);

  const worker = new Worker(RETRY_QUEUE, executorProcessor, {
    connection,
    concurrency: 5,
  });

  worker.on("completed", (job) => {
    console.log(`Retry job ${job.id} completed — ${job.name}`);
  });

  worker.on("failed", (job, err) => {
    console.error(`Retry job ${job?.id} failed — ${job?.name}: ${err.message}`);
  });

  worker.on("error", (err) => {
    console.error("Retry worker error:", err);
  });

  return worker;
}
