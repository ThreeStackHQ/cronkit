import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { workspaces } from "./workspaces";

export const httpMethodEnum = pgEnum("http_method", [
  "GET",
  "POST",
  "PUT",
  "DELETE",
  "PATCH",
]);

export const cronJobs = pgTable("cron_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  method: httpMethodEnum("method").notNull().default("GET"),
  headers: jsonb("headers").$type<Record<string, string>>(),
  body: text("body"),
  cronExpression: text("cron_expression").notNull(),
  timezone: varchar("timezone", { length: 64 }).notNull().default("UTC"),
  timeoutMs: integer("timeout_ms").notNull().default(30000),
  isPaused: boolean("is_paused").notNull().default(false),
  consecutiveFailures: integer("consecutive_failures").notNull().default(0),
  alertEmail: text("alert_email"),
  lastAlertSentAt: timestamp("last_alert_sent_at"),
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CronJob = typeof cronJobs.$inferSelect;
export type NewCronJob = typeof cronJobs.$inferInsert;
