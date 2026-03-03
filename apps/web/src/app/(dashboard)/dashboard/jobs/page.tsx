'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Plus,
  Play,
  Pencil,
  Trash2,
  Calendar,
  Globe,
  X,
} from 'lucide-react'
import { clsx } from 'clsx'
import * as Dialog from '@radix-ui/react-dialog'

// ── Types ──────────────────────────────────────────────────────

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
type JobStatus = 'active' | 'paused'
type RunStatus = 'success' | 'failed' | 'running'

interface Header {
  key: string
  value: string
}

interface CronJob {
  id: string
  name: string
  url: string
  method: HttpMethod
  schedule: string
  humanSchedule: string
  status: JobStatus
  lastRun: string
  lastRunStatus: RunStatus
  nextRun: string
}

interface JobFormData {
  name: string
  method: HttpMethod
  url: string
  schedule: string
  headers: Header[]
  body: string
  timeout: number
  maxRetries: number
  alertEnabled: boolean
  alertEmail: string
}

// ── Cron humanizer ─────────────────────────────────────────────

function humanizeCron(expr: string): string {
  const parts = expr.split(' ')
  if (parts.length !== 5) return expr

  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts

  if (minute?.startsWith('*/')) {
    const interval = minute.slice(2)
    return `Every ${interval} minute${interval === '1' ? '' : 's'}`
  }
  if (hour?.startsWith('*/')) {
    const interval = hour.slice(2)
    return `Every ${interval} hour${interval === '1' ? '' : 's'}`
  }
  if (minute !== undefined && hour !== undefined && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
    return `Daily at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
  }
  if (minute !== undefined && hour !== undefined && dayOfMonth === '*' && month === '*' && dayOfWeek === '1-5') {
    return `Weekdays at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
  }
  if (minute !== undefined && hour !== undefined && dayOfMonth === '*' && month === '*' && dayOfWeek === '0') {
    return `Sundays at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
  }
  return expr
}

// ── Mock data ──────────────────────────────────────────────────

const mockJobs: CronJob[] = [
  { id: '1', name: 'Sync Users', url: 'https://api.example.com/webhooks/sync-users', method: 'POST', schedule: '*/5 * * * *', humanSchedule: 'Every 5 minutes', status: 'active', lastRun: '2 min ago', lastRunStatus: 'success', nextRun: '3 min' },
  { id: '2', name: 'Generate Report', url: 'https://api.example.com/reports/generate', method: 'POST', schedule: '0 9 * * *', humanSchedule: 'Daily at 09:00', status: 'active', lastRun: '6 hrs ago', lastRunStatus: 'success', nextRun: '18 hrs' },
  { id: '3', name: 'Health Check', url: 'https://api.example.com/health', method: 'GET', schedule: '*/1 * * * *', humanSchedule: 'Every minute', status: 'active', lastRun: '30 sec ago', lastRunStatus: 'running', nextRun: '30 sec' },
  { id: '4', name: 'Send Digest', url: 'https://api.example.com/notifications/digest', method: 'POST', schedule: '0 18 * * 1-5', humanSchedule: 'Weekdays at 18:00', status: 'active', lastRun: '1 day ago', lastRunStatus: 'failed', nextRun: '6 hrs' },
  { id: '5', name: 'Clean Logs', url: 'https://api.example.com/admin/clean-logs', method: 'DELETE', schedule: '0 0 * * 0', humanSchedule: 'Sundays at 00:00', status: 'paused', lastRun: '4 days ago', lastRunStatus: 'success', nextRun: 'Paused' },
  { id: '6', name: 'Backup Database', url: 'https://api.example.com/admin/backup', method: 'POST', schedule: '0 2 * * *', humanSchedule: 'Daily at 02:00', status: 'active', lastRun: '22 hrs ago', lastRunStatus: 'success', nextRun: '4 hrs' },
]

const defaultFormData: JobFormData = {
  name: '',
  method: 'GET',
  url: '',
  schedule: '*/5 * * * *',
  headers: [{ key: '', value: '' }],
  body: '',
  timeout: 30,
  maxRetries: 3,
  alertEnabled: false,
  alertEmail: '',
}

// ── Status badge ───────────────────────────────────────────────

function StatusBadge({ status }: { status: RunStatus }) {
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

// ── Method badge ───────────────────────────────────────────────

function MethodBadge({ method }: { method: HttpMethod }) {
  const colors: Record<HttpMethod, string> = {
    GET: 'bg-emerald-900/40 text-emerald-400',
    POST: 'bg-blue-900/40 text-blue-400',
    PUT: 'bg-amber-900/40 text-amber-400',
    DELETE: 'bg-red-900/40 text-red-400',
    PATCH: 'bg-purple-900/40 text-purple-400',
  }
  return (
    <span className={clsx('rounded px-1.5 py-0.5 text-xs font-mono font-semibold', colors[method])}>
      {method}
    </span>
  )
}

// ── Job Form Modal ─────────────────────────────────────────────

function JobFormModal({
  open,
  onOpenChange,
  editJob,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editJob: CronJob | null
}) {
  const [form, setForm] = useState<JobFormData>(defaultFormData)

  useEffect(() => {
    if (editJob) {
      setForm({
        name: editJob.name,
        method: editJob.method,
        url: editJob.url,
        schedule: editJob.schedule,
        headers: [{ key: '', value: '' }],
        body: '',
        timeout: 30,
        maxRetries: 3,
        alertEnabled: false,
        alertEmail: '',
      })
    } else {
      setForm(defaultFormData)
    }
  }, [editJob, open])

  const updateField = useCallback(<K extends keyof JobFormData>(field: K, value: JobFormData[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }, [])

  const addHeader = useCallback(() => {
    setForm((prev) => ({ ...prev, headers: [...prev.headers, { key: '', value: '' }] }))
  }, [])

  const removeHeader = useCallback((index: number) => {
    setForm((prev) => ({
      ...prev,
      headers: prev.headers.filter((_, i) => i !== index),
    }))
  }, [])

  const updateHeader = useCallback((index: number, field: 'key' | 'value', val: string) => {
    setForm((prev) => ({
      ...prev,
      headers: prev.headers.map((h, i) => (i === index ? { ...h, [field]: val } : h)),
    }))
  }, [])

  const showBody = form.method === 'POST' || form.method === 'PUT' || form.method === 'PATCH'

  async function handleSave(activate: boolean) {
    const payload = { ...form, activate }
    try {
      await fetch('/api/jobs', {
        method: editJob ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    } catch {
      // graceful — modal closes anyway
    }
    onOpenChange(false)
  }

  const inputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-50 placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500'
  const labelClass = 'block text-sm font-medium text-slate-300 mb-1'

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-800 bg-[#0f172a] p-6 shadow-2xl focus:outline-none">
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold text-slate-50">
              {editJob ? 'Edit Job' : 'Create New Job'}
            </Dialog.Title>
            <Dialog.Close className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            {/* Name */}
            <div>
              <label className={labelClass}>Job Name</label>
              <input
                className={inputClass}
                placeholder="e.g. Sync Users"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
              />
            </div>

            {/* Method + URL */}
            <div className="grid grid-cols-[120px_1fr] gap-2">
              <div>
                <label className={labelClass}>Method</label>
                <select
                  className={inputClass}
                  value={form.method}
                  onChange={(e) => updateField('method', e.target.value as HttpMethod)}
                >
                  {(['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Endpoint URL</label>
                <input
                  className={inputClass}
                  type="url"
                  placeholder="https://api.example.com/webhook"
                  value={form.url}
                  onChange={(e) => updateField('url', e.target.value)}
                />
              </div>
            </div>

            {/* Cron */}
            <div>
              <label className={labelClass}>Cron Expression</label>
              <input
                className={inputClass}
                placeholder="*/5 * * * *"
                value={form.schedule}
                onChange={(e) => updateField('schedule', e.target.value)}
              />
              <p className="mt-1 text-xs text-violet-400">{humanizeCron(form.schedule)}</p>
            </div>

            {/* Headers */}
            <div>
              <label className={labelClass}>Headers</label>
              {form.headers.map((h, i) => (
                <div key={i} className="mb-2 flex gap-2">
                  <input
                    className={clsx(inputClass, 'flex-1')}
                    placeholder="Key"
                    value={h.key}
                    onChange={(e) => updateHeader(i, 'key', e.target.value)}
                  />
                  <input
                    className={clsx(inputClass, 'flex-1')}
                    placeholder="Value"
                    value={h.value}
                    onChange={(e) => updateHeader(i, 'value', e.target.value)}
                  />
                  <button
                    onClick={() => removeHeader(i)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                onClick={addHeader}
                className="text-xs text-violet-400 hover:text-violet-300"
              >
                + Add Header
              </button>
            </div>

            {/* Body */}
            {showBody && (
              <div>
                <label className={labelClass}>Request Body</label>
                <textarea
                  className={clsx(inputClass, 'h-24 resize-none font-mono text-xs')}
                  placeholder='{"key": "value"}'
                  value={form.body}
                  onChange={(e) => updateField('body', e.target.value)}
                />
              </div>
            )}

            {/* Timeout */}
            <div>
              <label className={labelClass}>Timeout</label>
              <select
                className={inputClass}
                value={form.timeout}
                onChange={(e) => updateField('timeout', Number(e.target.value))}
              >
                <option value={5}>5 seconds</option>
                <option value={10}>10 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>60 seconds</option>
              </select>
            </div>

            {/* Retries */}
            <div>
              <label className={labelClass}>Max Retries</label>
              <select
                className={inputClass}
                value={form.maxRetries}
                onChange={(e) => updateField('maxRetries', Number(e.target.value))}
              >
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} {n === 0 ? '(no retry)' : `(exponential delay)`}</option>
                ))}
              </select>
            </div>

            {/* Alerts */}
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.alertEnabled}
                  onChange={(e) => updateField('alertEnabled', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-violet-600 focus:ring-violet-500"
                />
                <span className="text-sm text-slate-300">Email alerts on failure</span>
              </label>
              {form.alertEnabled && (
                <input
                  className={inputClass}
                  type="email"
                  placeholder="alert@example.com"
                  value={form.alertEmail}
                  onChange={(e) => updateField('alertEmail', e.target.value)}
                />
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => handleSave(true)}
              className="flex-1 rounded-lg bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
            >
              Save &amp; Activate
            </button>
            <button
              onClick={() => handleSave(false)}
              className="flex-1 rounded-lg border border-slate-700 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Save as Paused
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// ── Jobs Page ──────────────────────────────────────────────────

export default function JobsPage() {
  const [jobs, setJobs] = useState<CronJob[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editJob, setEditJob] = useState<CronJob | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchJobs() {
      try {
        const res = await fetch('/api/jobs')
        if (!res.ok) throw new Error('API error')
        const data: unknown = await res.json()
        if (Array.isArray(data)) {
          setJobs(data as CronJob[])
        } else {
          setJobs(mockJobs)
        }
      } catch {
        setJobs(mockJobs)
      } finally {
        setLoading(false)
      }
    }
    fetchJobs()
  }, [])

  function handleEdit(job: CronJob) {
    setEditJob(job)
    setModalOpen(true)
  }

  function handleNew() {
    setEditJob(null)
    setModalOpen(true)
  }

  async function handleToggleStatus(job: CronJob) {
    const newStatus: JobStatus = job.status === 'active' ? 'paused' : 'active'
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, status: newStatus } : j))
    )
    try {
      await fetch(`/api/jobs/${job.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
    } catch {
      // revert on error
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: job.status } : j))
      )
    }
  }

  async function handleRunNow(jobId: string) {
    try {
      await fetch(`/api/jobs/${jobId}/run`, { method: 'POST' })
    } catch {
      // silent fail
    }
  }

  async function handleDelete(jobId: string) {
    setJobs((prev) => prev.filter((j) => j.id !== jobId))
    try {
      await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' })
    } catch {
      // silent fail — job removed from UI optimistically
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-50">Cron Jobs</h1>
        <button
          onClick={handleNew}
          className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Job
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center">
          <Calendar className="mx-auto mb-3 h-12 w-12 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-200">No cron jobs yet</h2>
          <p className="mt-2 text-sm text-slate-400">
            Create your first HTTP cron job to get started.
          </p>
          <button
            onClick={handleNew}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Job
          </button>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-500">
                <th className="px-5 py-3 font-medium">Job Name</th>
                <th className="px-5 py-3 font-medium">Endpoint</th>
                <th className="px-5 py-3 font-medium">Schedule</th>
                <th className="px-5 py-3 font-medium">Last Run</th>
                <th className="px-5 py-3 font-medium">Next Run</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id} className="border-b border-slate-800/50 last:border-0">
                  <td className="px-5 py-3">
                    <Link
                      href={`/dashboard/jobs/${job.id}`}
                      className="font-medium text-violet-400 hover:text-violet-300"
                    >
                      {job.name}
                    </Link>
                  </td>
                  <td className="max-w-[200px] px-5 py-3">
                    <div className="flex items-center gap-2">
                      <MethodBadge method={job.method} />
                      <span className="truncate font-mono text-xs text-slate-400">{job.url}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div>
                      <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-300">
                        {job.schedule}
                      </code>
                      <p className="mt-0.5 text-xs text-slate-500">{job.humanSchedule}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">{job.lastRun}</span>
                      <StatusBadge status={job.lastRunStatus} />
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-400">{job.nextRun}</td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => handleToggleStatus(job)}
                      className={clsx(
                        'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
                        job.status === 'active' ? 'bg-violet-600' : 'bg-slate-700'
                      )}
                    >
                      <span
                        className={clsx(
                          'inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform',
                          job.status === 'active' ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        )}
                      />
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleRunNow(job.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-green-400"
                        title="Run Now"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleEdit(job)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-violet-400"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(job.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <JobFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editJob={editJob}
      />
    </div>
  )
}
