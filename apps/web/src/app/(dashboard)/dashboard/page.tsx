'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Briefcase,
  Play,
  AlertTriangle,
  BarChart3,
  ExternalLink,
} from 'lucide-react'
import { clsx } from 'clsx'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

// ── Types ──────────────────────────────────────────────────────

interface DashboardStats {
  totalJobs: number
  runningNow: number
  failedToday: number
  totalExecutionsToday: number
}

interface RecentJob {
  id: string
  name: string
  schedule: string
  lastRunStatus: 'success' | 'failed' | 'running'
  nextRun: string
}

interface ChartDataPoint {
  day: string
  executions: number
}

interface RecentFailure {
  id: string
  jobName: string
  time: string
  error: string
}

// ── Mock data ──────────────────────────────────────────────────

const mockStats: DashboardStats = {
  totalJobs: 12,
  runningNow: 3,
  failedToday: 1,
  totalExecutionsToday: 247,
}

const mockJobs: RecentJob[] = [
  { id: '1', name: 'Sync Users', schedule: '*/5 * * * *', lastRunStatus: 'success', nextRun: '2 min' },
  { id: '2', name: 'Generate Report', schedule: '0 9 * * *', lastRunStatus: 'success', nextRun: '6 hrs' },
  { id: '3', name: 'Health Check', schedule: '*/1 * * * *', lastRunStatus: 'running', nextRun: '30 sec' },
  { id: '4', name: 'Send Digest', schedule: '0 18 * * 1-5', lastRunStatus: 'failed', nextRun: '1 day' },
  { id: '5', name: 'Clean Logs', schedule: '0 0 * * 0', lastRunStatus: 'success', nextRun: '3 days' },
]

const mockChart: ChartDataPoint[] = [
  { day: 'Mon', executions: 42 },
  { day: 'Tue', executions: 58 },
  { day: 'Wed', executions: 35 },
  { day: 'Thu', executions: 71 },
  { day: 'Fri', executions: 63 },
  { day: 'Sat', executions: 28 },
  { day: 'Sun', executions: 47 },
]

const mockFailures: RecentFailure[] = [
  { id: '1', jobName: 'Send Digest', time: '14:32', error: 'HTTP 503 — Service Unavailable' },
  { id: '2', jobName: 'Sync Users', time: '09:15', error: 'Timeout after 30s' },
  { id: '3', jobName: 'Generate Report', time: '03:00', error: 'HTTP 500 — Internal Server Error' },
]

// ── Status badge ───────────────────────────────────────────────

function StatusBadge({ status }: { status: 'success' | 'failed' | 'running' }) {
  return (
    <span
      className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', {
        'bg-green-900/40 text-green-400': status === 'success',
        'bg-red-900/40 text-red-400': status === 'failed',
        'bg-blue-900/40 text-blue-400': status === 'running',
      })}
    >
      {status === 'running' && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-400" />
      )}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

// ── KPI Card ───────────────────────────────────────────────────

interface KpiCardProps {
  label: string
  value: number
  icon: React.ComponentType<{ className?: string }>
  accent?: string
  pulse?: boolean
}

function KpiCard({ label, value, icon: Icon, accent = 'text-violet-400', pulse }: KpiCardProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <Icon className={clsx('h-5 w-5', accent)} />
      </div>
      <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-slate-50">
        {value.toLocaleString()}
        {pulse && (
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-green-500" />
        )}
      </p>
    </div>
  )
}

// ── Dashboard Page ─────────────────────────────────────────────

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>(mockStats)
  const [jobs] = useState<RecentJob[]>(mockJobs)
  const [chart] = useState<ChartDataPoint[]>(mockChart)
  const [failures] = useState<RecentFailure[]>(mockFailures)

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/dashboard/stats')
        if (!res.ok) throw new Error('API error')
        const data: unknown = await res.json()
        if (
          data &&
          typeof data === 'object' &&
          'totalJobs' in data &&
          'runningNow' in data &&
          'failedToday' in data &&
          'totalExecutionsToday' in data
        ) {
          setStats(data as DashboardStats)
        }
      } catch {
        // keep mock data
      }
    }
    fetchStats()
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-50">Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Jobs" value={stats.totalJobs} icon={Briefcase} />
        <KpiCard
          label="Running Now"
          value={stats.runningNow}
          icon={Play}
          accent="text-green-400"
          pulse
        />
        <KpiCard
          label="Failed Today"
          value={stats.failedToday}
          icon={AlertTriangle}
          accent="text-red-400"
        />
        <KpiCard
          label="Executions Today"
          value={stats.totalExecutionsToday}
          icon={BarChart3}
        />
      </div>

      {/* Chart + Recent Failures */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Area Chart */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">
            Executions — Last 7 Days
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart}>
                <defs>
                  <linearGradient id="colorExec" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="executions"
                  stroke="#8b5cf6"
                  fill="url(#colorExec)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Failures */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">
            Recent Failures
          </h2>
          <div className="space-y-3">
            {failures.map((f) => (
              <div
                key={f.id}
                className="rounded-lg border border-slate-800 bg-slate-800/40 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-200">{f.jobName}</span>
                  <span className="text-xs text-slate-500">{f.time}</span>
                </div>
                <p className="mt-1 text-xs text-red-400">{f.error}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/60">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-300">Recent Jobs</h2>
          <Link
            href="/dashboard/jobs"
            className="flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300"
          >
            View All <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-500">
                <th className="px-5 py-3 font-medium">Job Name</th>
                <th className="px-5 py-3 font-medium">Schedule</th>
                <th className="px-5 py-3 font-medium">Last Run</th>
                <th className="px-5 py-3 font-medium">Next Run</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr
                  key={job.id}
                  className="border-b border-slate-800/50 last:border-0"
                >
                  <td className="px-5 py-3">
                    <Link
                      href={`/dashboard/jobs/${job.id}`}
                      className="font-medium text-violet-400 hover:text-violet-300"
                    >
                      {job.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-300">
                      {job.schedule}
                    </code>
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={job.lastRunStatus} />
                  </td>
                  <td className="px-5 py-3 text-slate-400">{job.nextRun}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
