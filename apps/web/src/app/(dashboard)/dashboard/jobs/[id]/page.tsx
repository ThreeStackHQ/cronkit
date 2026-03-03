'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  Play,
  Pencil,
  Pause,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  Timer,
  BarChart3,
} from 'lucide-react'
import { clsx } from 'clsx'

// ── Types ──────────────────────────────────────────────────────

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
type RunStatus = 'success' | 'failed' | 'running'

interface JobDetail {
  id: string
  name: string
  url: string
  method: HttpMethod
  schedule: string
  humanSchedule: string
  status: 'active' | 'paused'
  timeout: number
  maxRetries: number
  headers: Record<string, string>
  body: string | null
  alertEmail: string | null
  createdAt: string
}

interface Execution {
  id: string
  startedAt: string
  duration: number
  status: RunStatus
  httpStatus: number | null
  responsePreview: string
  retryCount: number
}

interface JobStats {
  successRate: number
  avgDuration: number
  totalExecutions: number
}

// ── Mock data ──────────────────────────────────────────────────

const mockJob: JobDetail = {
  id: '1',
  name: 'Sync Users',
  url: 'https://api.example.com/webhooks/sync-users',
  method: 'POST',
  schedule: '*/5 * * * *',
  humanSchedule: 'Every 5 minutes',
  status: 'active',
  timeout: 30,
  maxRetries: 3,
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sk-***' },
  body: '{"full": true}',
  alertEmail: 'dev@example.com',
  createdAt: '2024-11-15T10:30:00Z',
}

const mockExecutions: Execution[] = Array.from({ length: 20 }, (_, i) => ({
  id: String(i + 1),
  startedAt: new Date(Date.now() - i * 300000).toISOString(),
  duration: Math.floor(Math.random() * 2000) + 100,
  status: (i === 3 ? 'failed' : i === 0 ? 'running' : 'success') as RunStatus,
  httpStatus: i === 3 ? 503 : i === 0 ? null : 200,
  responsePreview: i === 3 ? '{"error":"Service Unavailable"}' : '{"ok":true,"synced":42}',
  retryCount: i === 3 ? 2 : 0,
}))

const mockStats: JobStats = {
  successRate: 94.5,
  avgDuration: 342,
  totalExecutions: 1247,
}

// ── Status badge ───────────────────────────────────────────────

function StatusBadge({ status }: { status: RunStatus }) {
  return (
    <span
      className={clsx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', {
        'bg-green-900/40 text-green-400': status === 'success',
        'bg-red-900/40 text-red-400': status === 'failed',
        'bg-blue-900/40 text-blue-400': status === 'running',
      })}
    >
      {status === 'running' && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-400" />
      )}
      {status === 'success' && <CheckCircle2 className="h-3 w-3" />}
      {status === 'failed' && <XCircle className="h-3 w-3" />}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

function JobStatusBadge({ status }: { status: 'active' | 'paused' }) {
  return (
    <span
      className={clsx('rounded-full px-2.5 py-1 text-xs font-medium', {
        'bg-green-900/40 text-green-400': status === 'active',
        'bg-slate-700 text-slate-400': status === 'paused',
      })}
    >
      {status === 'active' ? 'Active' : 'Paused'}
    </span>
  )
}

// ── Page ───────────────────────────────────────────────────────

export default function JobDetailPage() {
  const params = useParams()
  const jobId = typeof params.id === 'string' ? params.id : ''

  const [job, setJob] = useState<JobDetail>(mockJob)
  const [executions, setExecutions] = useState<Execution[]>(mockExecutions)
  const [stats, setStats] = useState<JobStats>(mockStats)

  useEffect(() => {
    async function fetchData() {
      try {
        const [jobRes, execRes, statsRes] = await Promise.all([
          fetch(`/api/jobs/${jobId}`),
          fetch(`/api/jobs/${jobId}/executions`),
          fetch(`/api/jobs/${jobId}/stats`),
        ])

        if (jobRes.ok) {
          const data: unknown = await jobRes.json()
          if (data && typeof data === 'object' && 'name' in data) {
            setJob(data as JobDetail)
          }
        }
        if (execRes.ok) {
          const data: unknown = await execRes.json()
          if (Array.isArray(data)) setExecutions(data as Execution[])
        }
        if (statsRes.ok) {
          const data: unknown = await statsRes.json()
          if (data && typeof data === 'object' && 'successRate' in data) {
            setStats(data as JobStats)
          }
        }
      } catch {
        // keep mock data
      }
    }
    fetchData()
  }, [jobId])

  async function handleRunNow() {
    try {
      await fetch(`/api/jobs/${jobId}/run`, { method: 'POST' })
    } catch {
      // silent
    }
  }

  async function handleTogglePause() {
    const newStatus = job.status === 'active' ? 'paused' : 'active'
    setJob((prev) => ({ ...prev, status: newStatus }))
    try {
      await fetch(`/api/jobs/${jobId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
    } catch {
      setJob((prev) => ({ ...prev, status: job.status }))
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/jobs"
          className="mb-3 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Jobs
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-50">{job.name}</h1>
            <JobStatusBadge status={job.status} />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleRunNow}
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
            >
              <Play className="h-4 w-4" />
              Run Now
            </button>
            <Link
              href={`/dashboard/jobs/${jobId}`}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Link>
            <button
              onClick={handleTogglePause}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              {job.status === 'active' ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Resume
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <CheckCircle2 className="h-4 w-4 text-green-400" />
            Success Rate
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-50">{stats.successRate}%</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Timer className="h-4 w-4 text-violet-400" />
            Avg Duration
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-50">{stats.avgDuration}ms</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <BarChart3 className="h-4 w-4 text-violet-400" />
            Total Executions
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-50">{stats.totalExecutions.toLocaleString()}</p>
        </div>
      </div>

      {/* Config Summary */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-300">Configuration</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div>
              <p className="text-xs text-slate-500">Endpoint</p>
              <div className="mt-1 flex items-center gap-2">
                <span className={clsx('rounded px-1.5 py-0.5 text-xs font-mono font-semibold', {
                  'bg-blue-900/40 text-blue-400': job.method === 'POST',
                  'bg-emerald-900/40 text-emerald-400': job.method === 'GET',
                  'bg-amber-900/40 text-amber-400': job.method === 'PUT',
                  'bg-red-900/40 text-red-400': job.method === 'DELETE',
                  'bg-purple-900/40 text-purple-400': job.method === 'PATCH',
                })}>
                  {job.method}
                </span>
                <code className="text-sm text-slate-300">{job.url}</code>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Schedule</p>
              <div className="mt-1 flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-500" />
                <code className="text-sm text-slate-300">{job.schedule}</code>
                <span className="text-xs text-slate-500">({job.humanSchedule})</span>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Timeout</p>
              <p className="mt-1 text-sm text-slate-300">{job.timeout}s</p>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-slate-500">Retries</p>
              <div className="mt-1 flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-slate-500" />
                <span className="text-sm text-slate-300">
                  {job.maxRetries} retries (exponential backoff)
                </span>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Headers</p>
              <div className="mt-1 space-y-1">
                {Object.entries(job.headers).map(([k, v]) => (
                  <div key={k} className="font-mono text-xs text-slate-400">
                    <span className="text-slate-500">{k}:</span> {v}
                  </div>
                ))}
              </div>
            </div>
            {job.alertEmail && (
              <div>
                <p className="text-xs text-slate-500">Alert Email</p>
                <p className="mt-1 text-sm text-slate-300">{job.alertEmail}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Execution History */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/60">
        <div className="border-b border-slate-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-300">
            Execution History (Last 20)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-500">
                <th className="px-5 py-3 font-medium">Started At</th>
                <th className="px-5 py-3 font-medium">Duration</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">HTTP</th>
                <th className="px-5 py-3 font-medium">Response</th>
                <th className="px-5 py-3 font-medium">Retries</th>
              </tr>
            </thead>
            <tbody>
              {executions.map((exec) => (
                <tr key={exec.id} className="border-b border-slate-800/50 last:border-0">
                  <td className="px-5 py-3 text-xs text-slate-400">
                    {new Date(exec.startedAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-300">
                    {exec.duration}ms
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={exec.status} />
                  </td>
                  <td className="px-5 py-3">
                    {exec.httpStatus ? (
                      <span
                        className={clsx('font-mono text-xs', {
                          'text-green-400': exec.httpStatus >= 200 && exec.httpStatus < 300,
                          'text-red-400': exec.httpStatus >= 400,
                        })}
                      >
                        {exec.httpStatus}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">—</span>
                    )}
                  </td>
                  <td className="max-w-[200px] px-5 py-3">
                    <code className="truncate block text-xs text-slate-400">
                      {exec.responsePreview}
                    </code>
                  </td>
                  <td className="px-5 py-3">
                    {exec.retryCount > 0 ? (
                      <span className="flex items-center gap-1 text-xs text-amber-400">
                        <RotateCcw className="h-3 w-3" />
                        {exec.retryCount}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
