import { Worker } from "bullmq";
import { httpProcessor } from "./processors/http";

export const QUEUE_NAME = "cron-jobs";

export function createCronWorker(redisUrl: string) {
  // BullMQ v5 accepts RedisOptions (including url) as ConnectionOptions
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const connection: any = { url: redisUrl, maxRetriesPerRequest: null };

  const worker = new Worker(QUEUE_NAME, httpProcessor, {
    connection,
    concurrency: 10,
  });

  worker.on("completed", (job) => {
    console.log(`✅ Job ${job.id} completed — ${job.name}`);
  });

  worker.on("failed", (job, err) => {
    console.error(`❌ Job ${job?.id} failed — ${job?.name}:`, err.message);
  });

  worker.on("error", (err) => {
    console.error("Worker error:", err);
  });

  return worker;
}
