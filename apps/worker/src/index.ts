import { createCronWorker } from "./worker";
import { createScheduler } from "./scheduler";

const REDIS_URL = process.env.REDIS_URL;

if (!REDIS_URL) {
  console.error("❌ REDIS_URL environment variable is required");
  process.exit(1);
}

console.log("🚀 CronKit Worker starting...");
console.log(`📡 Connecting to Redis: ${REDIS_URL.replace(/\/\/.*@/, "//***@")}`);

const worker = createCronWorker(REDIS_URL);
const scheduler = createScheduler(REDIS_URL);

console.log("✅ CronKit Worker ready — listening for jobs");

// Graceful shutdown
async function shutdown() {
  console.log("\n🛑 Shutting down worker...");
  await worker.close();
  await scheduler.close();
  console.log("👋 Worker stopped");
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
