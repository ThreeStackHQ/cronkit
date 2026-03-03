// QueueScheduler was removed in BullMQ v5 — scheduling is now built into the Worker.
// This file is kept as a placeholder for future scheduling utilities.

export type SchedulerHandle = {
  close: () => Promise<void>;
};

export function createScheduler(_redisUrl: string): SchedulerHandle {
  // No-op in BullMQ v5 — delayed/repeatable jobs are handled by the Worker itself.
  return {
    async close() {
      // nothing to clean up
    },
  };
}
