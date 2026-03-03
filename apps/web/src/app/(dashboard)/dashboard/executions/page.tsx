'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Timer,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  X,
  Eye,
} from 'lucide-react'
import { clsx } from 'clsx'
import * as Dialog from '@radix-ui/react-dialog'

// ── Types ──────────────────────────────────────────────────────

type RunStatus = 'success' | 'failed' | 'running'

interface Execution {
  id: string
  jobId: string
  jobName: string
  startedAt: string
  duration: number
  status: RunStatus
  httpStatus: number | null
  responsePreview: string
  retryCount: number
  requestUrl: string
  requestMethod: string
  requestHeaders: Record<string, string>
  requestBody: string | null
  responseBody: string
  responseHeaders: Record<string, string>
}

interface FilterState {
  jobId: string
  status: 'all' | RunStatus
  dateFrom: string
  dateTo: string
}

// ── Mock data ──────────────────────────────────────────────────

const jobNames = ['Sync Users', 'Generate Report', 'Health Check', 'Send Digest', 'Clean Logs', 'Backup DB']

const mockExecutions: Execution[] = Array.from({ length: 75 }, (_, i) => {
  const status: RunStatus = i % 7 === 3 ? 'failed' : i === 0 ? 'running' : 'success'
  const jobIndex = i % jobNames.length
  return {
    id: String(i + 1),
    jobId: String(jobIndex + 1),
    jobName: jobNames[jobIndex] ?? 'Unknown',
    startedAt: new Date(Date.now() - i * 180000).toISOString(),
    duration: Math.floor(Math.random() * 3000) + 50,
    status,
    httpStatus: status === 'running' ? null : status === 'failed' ? 503 : 200,
    responsePreview: status === 'failed' ? '{"error":"Service Unavailable"}' : '{"ok":true}',
    retryCount: status === 'failed' ? 2 : 0,
    requestUrl: `https://api.example.com/webhooks/${(jobNames[jobIndex] ?? 'unknown').toLowerCase().replace(/\s/g, '-')}`,
    requestMethod: 'POST',
    requestHeaders: { 'Content-Type': 'application/json', Authorization: 'Bearer sk-***' },
    requestBody: '{"full":true}',
    responseBody: status === 'failed'
      ? '{"error":"Service Unavailable","message":"Backend is down"}'
      : '{"ok":true,"processed":42,"duration_ms":' + (Math.floor(Math.random() * 2000) + 50) + '}',
    responseHeaders: { 'content-type': 'application/json', 'x-request-id': `req-${i + 1}` },
  }
})

// ── Status badge ───────────────────────────────────────────────

function StatusBadge({ status }: { status: RunStatus }) {
  return (
    <span
      className={clsx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium', {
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

// ── Execution Detail Modal ─────────────────────────────────────

function ExecutionDetailModal({
  execution,
  open,
  onOpenChange,
}: {
  execution: Execution | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (!execution) return null

  const sectionClass = 'rounded-lg border border-slate-800 bg-slate-800/40 p-4'
  const labelClass = 'text-xs font-medium uppercase text-slate-500 mb-2'

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-800 bg-[#0f172a] p-6 shadow-2xl focus:outline-none">
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold text-slate-50">
              Execution Detail
            </Dialog.Title>
            <Dialog.Close className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            {/* Summary */}
            <div className="flex flex-wrap gap-4">
              <div>
                <p className="text-xs text-slate-500">Job</p>
                <p className="text-sm font-medium text-violet-400">{execution.jobName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <StatusBadge status={execution.status} />
              </div>
              <div>
                <p className="text-xs text-slate-500">Duration</p>
                <p className="text-sm text-slate-300">{execution.duration}ms</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">HTTP Status</p>
                <p className={clsx('text-sm font-mono', {
                  'text-green-400': execution.httpStatus !== null && execution.httpStatus < 400,
                  'text-red-400': execution.httpStatus !== null && execution.httpStatus >= 400,
                  'text-slate-500': execution.httpStatus === null,
                })}>
                  {execution.httpStatus ?? '—'}
                </p>
              </div>
              {execution.retryCount > 0 && (
                <div>
                  <p className="text-xs text-slate-500">Retries</p>
                  <p className="text-sm text-amber-400">{execution.retryCount}</p>
                </div>
              )}
            </div>

            {/* Request */}
            <div className={sectionClass}>
              <p className={labelClass}>Request</p>
              <p className="mb-2 font-mono text-xs text-slate-300">
                {execution.requestMethod} {execution.requestUrl}
              </p>
              <div className="mb-2 space-y-0.5">
                {Object.entries(execution.requestHeaders).map(([k, v]) => (
                  <p key={k} className="font-mono text-xs text-slate-500">
                    {k}: {v}
                  </p>
                ))}
              </div>
              {execution.requestBody && (
                <pre className="rounded bg-slate-900 p-2 font-mono text-xs text-slate-400 overflow-x-auto">
                  {execution.requestBody}
                </pre>
              )}
            </div>

            {/* Response */}
            <div className={sectionClass}>
              <p className={labelClass}>Response</p>
              <div className="mb-2 space-y-0.5">
                {Object.entries(execution.responseHeaders).map(([k, v]) => (
                  <p key={k} className="font-mono text-xs text-slate-500">
                    {k}: {v}
                  </p>
                ))}
              </div>
              <pre className="rounded bg-slate-900 p-2 font-mono text-xs text-slate-400 overflow-x-auto">
                {execution.responseBody}
              </pre>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// ── Page ───────────────────────────────────────────────────────

const PAGE_SIZE = 25

export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<Execution[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<FilterState>({
    jobId: '',
    status: 'all',
    dateFrom: '',
    dateTo: '',
  })
  const [detailExec, setDetailExec] = useState<Execution | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  useEffect(() => {
    async function fetchExecutions() {
      try {
        const res = await fetch('/api/executions')
        if (!res.ok) throw new Error('API error')
        const data: unknown = await res.json()
        if (Array.isArray(data)) {
          setExecutions(data as Execution[])
        } else {
          setExecutions(mockExecutions)
        }
      } catch {
        setExecutions(mockExecutions)
      } finally {
        setLoading(false)
      }
    }
    fetchExecutions()
  }, [])

  // Derive unique job list from executions
  const uniqueJobs = useMemo(() => {
    const map = new Map<string, string>()
    for (const e of executions) {
      if (!map.has(e.jobId)) map.set(e.jobId, e.jobName)
    }
    return Array.from(map.entries())
  }, [executions])

  // Filter
  const filtered = useMemo(() => {
    return executions.filter((e) => {
      if (filters.jobId && e.jobId !== filters.jobId) return false
      if (filters.status !== 'all' && e.status !== filters.status) return false
      if (filters.dateFrom && new Date(e.startedAt) < new Date(filters.dateFrom)) return false
      if (filters.dateTo && new Date(e.startedAt) > new Date(filters.dateTo + 'T23:59:59')) return false
      return true
    })
  }, [executions, filters])

  // Stats
  const stats = useMemo(() => {
    const total = filtered.length
    const succeeded = filtered.filter((e) => e.status === 'success').length
    const avgDuration = total > 0
      ? Math.round(filtered.reduce((sum, e) => sum + e.duration, 0) / total)
      : 0
    return {
      total,
      successRate: total > 0 ? ((succeeded / total) * 100).toFixed(1) : '0',
      avgDuration,
    }
  }, [filtered])

  // Paginate
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleViewDetail(exec: Execution) {
    setDetailExec(exec)
    setDetailOpen(true)
  }

  const inputClass =
    'rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-50 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500'

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-50">Execution History</h1>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <Filter className="hidden h-5 w-5 text-slate-500 sm:block" />
        <div>
          <label className="mb-1 block text-xs text-slate-500">Job</label>
          <select
            className={inputClass}
            value={filters.jobId}
            onChange={(e) => { setFilters((p) => ({ ...p, jobId: e.target.value })); setPage(1) }}
          >
            <option value="">All Jobs</option>
            {uniqueJobs.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">Status</label>
          <select
            className={inputClass}
            value={filters.status}
            onChange={(e) => { setFilters((p) => ({ ...p, status: e.target.value as FilterState['status'] })); setPage(1) }}
          >
            <option value="all">All</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="running">Running</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">From</label>
          <input
            type="date"
            className={inputClass}
            value={filters.dateFrom}
            onChange={(e) => { setFilters((p) => ({ ...p, dateFrom: e.target.value })); setPage(1) }}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">To</label>
          <input
            type="date"
            className={inputClass}
            value={filters.dateTo}
            onChange={(e) => { setFilters((p) => ({ ...p, dateTo: e.target.value })); setPage(1) }}
          />
        </div>
      </div>

      {/* Stats Header */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <BarChart3 className="h-4 w-4 text-violet-400" />
            Total Executions
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-50">{stats.total}</p>
        </div>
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
      </div>

      {/* Table */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-xs uppercase text-slate-500">
              <th className="px-5 py-3 font-medium">Job Name</th>
              <th className="px-5 py-3 font-medium">Started At</th>
              <th className="px-5 py-3 font-medium">Duration</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">HTTP</th>
              <th className="px-5 py-3 font-medium">Response</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((exec) => (
              <tr key={exec.id} className="border-b border-slate-800/50 last:border-0">
                <td className="px-5 py-3">
                  <Link
                    href={`/dashboard/jobs/${exec.jobId}`}
                    className="font-medium text-violet-400 hover:text-violet-300"
                  >
                    {exec.jobName}
                  </Link>
                </td>
                <td className="px-5 py-3 text-xs text-slate-400">
                  {new Date(exec.startedAt).toLocaleString()}
                </td>
                <td className="px-5 py-3 text-xs text-slate-300">{exec.duration}ms</td>
                <td className="px-5 py-3">
                  <StatusBadge status={exec.status} />
                </td>
                <td className="px-5 py-3">
                  {exec.httpStatus ? (
                    <span className={clsx('font-mono text-xs', {
                      'text-green-400': exec.httpStatus < 400,
                      'text-red-400': exec.httpStatus >= 400,
                    })}>
                      {exec.httpStatus}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </td>
                <td className="max-w-[180px] px-5 py-3">
                  <code className="block truncate text-xs text-slate-400">
                    {exec.responsePreview}
                  </code>
                </td>
                <td className="px-5 py-3">
                  <button
                    onClick={() => handleViewDetail(exec)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-violet-400"
                    title="View Details"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="flex items-center px-3 text-sm text-slate-400">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ExecutionDetailModal
        execution={detailExec}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  )
}
