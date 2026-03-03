import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(10, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(8, "REDIS_URL is required"),
  NEXTAUTH_SECRET: z.string().min(32, "NEXTAUTH_SECRET must be at least 32 characters"),
  NEXTAUTH_URL: z.string().url("NEXTAUTH_URL must be a valid URL"),
  RESEND_API_KEY: z.string().min(8, "RESEND_API_KEY is required"),
  STRIPE_SECRET_KEY: z.string().min(10, "STRIPE_SECRET_KEY is required"),
  STRIPE_WEBHOOK_SECRET: z.string().min(10, "STRIPE_WEBHOOK_SECRET is required"),
  CRON_SECRET: z.string().min(32, "CRON_SECRET must be at least 32 characters"),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("❌ Invalid environment variables:");
    console.error(parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment variables. Check your .env file.");
  }
  return parsed.data;
}

export const env = validateEnv();
