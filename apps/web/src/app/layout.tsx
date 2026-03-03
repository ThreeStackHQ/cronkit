import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CronKit — HTTP Cron Job Scheduling",
  description: "Reliable HTTP cron job scheduling for indie SaaS. $9/mo.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-50 antialiased">
        {children}
      </body>
    </html>
  );
}
