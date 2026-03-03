import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { cronJobs } from "./cron-jobs";

export const executionStatusEnum = pgEnum("execution_status", [
  "pending",
  "running",
  "success",
  "failure",
]);

export const executions = pgTable("executions", {
  id: uuid("id").primaryKey().defaultRandom(),
  cronJobId: uuid("cron_job_id")
    .notNull()
    .references(() => cronJobs.id, { onDelete: "cascade" }),
  triggeredAt: timestamp("triggered_at").defaultNow().notNull(),
  status: executionStatusEnum("status").notNull().default("pending"),
  httpStatus: integer("http_status"),
  responseBodyTruncated: text("response_body_truncated"),
  attemptNumber: integer("attempt_number").notNull().default(1),
  isManual: boolean("is_manual").notNull().default(false),
  durationMs: integer("duration_ms"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Execution = typeof executions.$inferSelect;
export type NewExecution = typeof executions.$inferInsert;
