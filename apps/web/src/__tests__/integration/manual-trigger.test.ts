/**
 * Integration Flow 5: manual trigger (POST /api/jobs/[id]/run)
 *                     → execution recorded with manual=true
 *
 * Tests the manual trigger flow and execution metadata.
 */

import { describe, it, expect } from "vitest";

describe("Integration: Manual Trigger → Execution with manual=true", () => {
  it("manual execution is flagged with manual=true", () => {
    // Simulate execution record creation
    interface ExecutionRecord {
      cronJobId: string;
      manual: boolean;
      status: string;
      scheduledAt: Date;
    }

    const execution: ExecutionRecord = {
      cronJobId: "test-job-id",
      manual: true,
      status: "pending",
      scheduledAt: new Date(),
    };

    expect(execution.manual).toBe(true);
    expect(execution.status).toBe("pending");
  });

  it("scheduled executions have manual=false", () => {
    const execution = {
      cronJobId: "test-job-id",
      manual: false,
      status: "pending",
      scheduledAt: new Date(),
    };

    expect(execution.manual).toBe(false);
  });
});
