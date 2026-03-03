import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4">
      <div className="text-center">
        <div className="mb-4 flex items-center justify-center gap-2">
          <span className="text-4xl">⏰</span>
          <h1 className="text-4xl font-bold tracking-tight text-slate-50">
            Cron<span className="text-green-500">Kit</span>
          </h1>
        </div>
        <p className="mb-8 text-lg text-slate-400">
          Reliable HTTP cron job scheduling for indie SaaS.{" "}
          <span className="text-green-500 font-semibold">$9/mo.</span>
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/signup"
            className="rounded-lg bg-green-500 px-6 py-3 font-semibold text-slate-950 hover:bg-green-400 transition-colors"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-700 px-6 py-3 font-semibold text-slate-300 hover:border-slate-500 hover:text-slate-100 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}
