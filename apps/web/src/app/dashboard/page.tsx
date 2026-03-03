export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-50">
            Cron <span className="text-green-500">Jobs</span>
          </h1>
          <button className="rounded-lg bg-green-500 px-4 py-2 font-semibold text-slate-950 hover:bg-green-400 transition-colors">
            + New Job
          </button>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
          <div className="mb-3 text-4xl">⏰</div>
          <h2 className="text-lg font-semibold text-slate-200">
            No cron jobs yet
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Create your first HTTP cron job to get started.
          </p>
        </div>
      </div>
    </main>
  );
}
