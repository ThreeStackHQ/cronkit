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
  "failed",
  "timeout",
]);

export const executions = pgTable("executions", {
  id: uuid("id").primaryKey().defaultRandom(),
  cronJobId: uuid("cron_job_id")
    .notNull()
    .references(() => cronJobs.id, { onDelete: "cascade" }),
  status: executionStatusEnum("status").notNull().default("pending"),
  statusCode: integer("status_code"),
  responseBody: text("response_body"),
  errorMessage: text("error_message"),
  durationMs: integer("duration_ms"),
  manual: boolean("manual").notNull().default(false),
  scheduledAt: timestamp("scheduled_at").notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Execution = typeof executions.$inferSelect;
export type NewExecution = typeof executions.$inferInsert;
