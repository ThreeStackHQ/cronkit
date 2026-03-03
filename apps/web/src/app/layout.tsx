import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://cronkit.io"),
  title: {
    default: "CronKit — HTTP Cron Job Scheduling",
    template: "%s | CronKit",
  },
  description:
    "Reliable HTTP cron job scheduling for developers. Schedule any endpoint with cron expressions, automatic retries, execution history, and email alerts. Free tier available.",
  keywords: [
    "cron job",
    "HTTP scheduler",
    "API scheduling",
    "cron job monitoring",
    "webhook scheduler",
    "job scheduler",
    "SaaS cron",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://cronkit.io",
    siteName: "CronKit",
    title: "CronKit — Schedule Any HTTP Endpoint",
    description:
      "Reliable cron job scheduling for your APIs. Retries, monitoring, and alerts included. Start free.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "CronKit — HTTP Cron Job Scheduling",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CronKit — Schedule Any HTTP Endpoint",
    description:
      "Reliable cron job scheduling for your APIs. Retries, monitoring, and alerts included.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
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
