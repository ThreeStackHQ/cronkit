import { createExecutorWorker, createRetryWorker } from "./worker";

const REDIS_URL = process.env.REDIS_URL;

if (!REDIS_URL) {
  console.error("REDIS_URL environment variable is required");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL environment variable is required");
  process.exit(1);
}

console.log("CronKit Worker starting...");
console.log(`Connecting to Redis: ${REDIS_URL.replace(/\/\/.*@/, "//***@")}`);

const executorWorker = createExecutorWorker(REDIS_URL);
const retryWorker = createRetryWorker(REDIS_URL);

console.log("CronKit Worker ready — listening for jobs");

async function shutdown(): Promise<void> {
  console.log("\nShutting down workers...");
  await Promise.all([executorWorker.close(), retryWorker.close()]);
  console.log("Workers stopped");
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
