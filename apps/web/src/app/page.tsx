'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Clock,
  Globe,
  Timer,
  RotateCcw,
  History,
  Bell,
  Code2,
  ArrowRight,
  Check,
  Star,
  Zap,
  Shield,
  BarChart3,
  Menu,
  X,
} from 'lucide-react'
import { clsx } from 'clsx'

// ── JSON-LD ────────────────────────────────────────────────────

function JsonLd() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'CronKit',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    description: 'Reliable HTTP cron job scheduling for developers. Schedule any HTTP endpoint with cron expressions, retries, and monitoring.',
    url: 'https://cronkit.io',
    offers: [
      {
        '@type': 'Offer',
        name: 'Free',
        price: '0',
        priceCurrency: 'USD',
      },
      {
        '@type': 'Offer',
        name: 'Pro',
        price: '9',
        priceCurrency: 'USD',
        billingPeriod: 'month',
      },
    ],
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

// ── Feature Card ───────────────────────────────────────────────

interface FeatureCardProps {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}

function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-6 transition-colors hover:border-violet-600/40">
      <Icon className="mb-3 h-8 w-8 text-violet-400" />
      <h3 className="mb-2 text-lg font-semibold text-slate-50">{title}</h3>
      <p className="text-sm text-slate-400">{description}</p>
    </div>
  )
}

// ── Step Card ──────────────────────────────────────────────────

function StepCard({ step, icon: Icon, title, description }: {
  step: number
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-violet-600/20 text-violet-400">
        <Icon className="h-7 w-7" />
      </div>
      <span className="mb-2 inline-block rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-bold text-white">
        {step}
      </span>
      <h3 className="mb-2 text-lg font-semibold text-slate-50">{title}</h3>
      <p className="text-sm text-slate-400">{description}</p>
    </div>
  )
}

// ── Testimonial ────────────────────────────────────────────────

function Testimonial({ quote, name, role }: { quote: string; name: string; role: string }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-6">
      <div className="mb-3 flex gap-1 text-violet-400">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className="h-4 w-4 fill-current" />
        ))}
      </div>
      <p className="mb-4 text-sm text-slate-300">&ldquo;{quote}&rdquo;</p>
      <div>
        <p className="text-sm font-semibold text-slate-200">{name}</p>
        <p className="text-xs text-slate-500">{role}</p>
      </div>
    </div>
  )
}

// ── Comparison Table ───────────────────────────────────────────

const comparisonFeatures = [
  { name: 'Free Tier', cronkit: '5 jobs, 100/day', cronjob: '4 jobs, 60/day', easycron: '1 job' },
  { name: 'Min Interval', cronkit: '1 minute', cronjob: '1 minute', easycron: '20 minutes' },
  { name: 'Retry Logic', cronkit: 'Exponential backoff', cronjob: 'No', easycron: 'Basic' },
  { name: 'Execution History', cronkit: '30 days', cronjob: '7 days', easycron: '14 days' },
  { name: 'Email Alerts', cronkit: 'Included', cronjob: 'Paid only', easycron: 'Paid only' },
  { name: 'REST API', cronkit: 'Full API', cronjob: 'Limited', easycron: 'Full API' },
  { name: 'Custom Headers', cronkit: 'Yes', cronjob: 'Paid only', easycron: 'Yes' },
  { name: 'Pro Price', cronkit: '$9/mo', cronjob: '$12/mo', easycron: '$15/mo' },
]

function ComparisonTable() {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-800">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-800 bg-slate-900/80">
            <th className="px-5 py-3 text-slate-400 font-medium">Feature</th>
            <th className="px-5 py-3 text-violet-400 font-semibold">CronKit</th>
            <th className="px-5 py-3 text-slate-400 font-medium">cron-job.org</th>
            <th className="px-5 py-3 text-slate-400 font-medium">EasyCron</th>
          </tr>
        </thead>
        <tbody>
          {comparisonFeatures.map((f) => (
            <tr key={f.name} className="border-b border-slate-800/50 last:border-0">
              <td className="px-5 py-3 text-slate-300">{f.name}</td>
              <td className="px-5 py-3 font-medium text-slate-50">{f.cronkit}</td>
              <td className="px-5 py-3 text-slate-400">{f.cronjob}</td>
              <td className="px-5 py-3 text-slate-400">{f.easycron}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Pricing ────────────────────────────────────────────────────

function PricingSection() {
  const [annual, setAnnual] = useState(false)
  const proPrice = annual ? '$7' : '$9'
  const proPeriod = annual ? '/mo (billed yearly)' : '/mo'

  return (
    <div>
      {/* Toggle */}
      <div className="mb-8 flex items-center justify-center gap-3">
        <span className={clsx('text-sm', !annual ? 'text-slate-50' : 'text-slate-500')}>Monthly</span>
        <button
          onClick={() => setAnnual(!annual)}
          className={clsx(
            'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
            annual ? 'bg-violet-600' : 'bg-slate-700'
          )}
        >
          <span
            className={clsx(
              'inline-block h-4 w-4 rounded-full bg-white transition-transform',
              annual ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </button>
        <span className={clsx('text-sm', annual ? 'text-slate-50' : 'text-slate-500')}>
          Annual <span className="text-violet-400 font-semibold">(20% off)</span>
        </span>
      </div>

      <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2">
        {/* Free */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8">
          <h3 className="text-lg font-semibold text-slate-50">Free</h3>
          <p className="mt-1 text-sm text-slate-400">For side projects</p>
          <p className="mt-4 text-4xl font-bold text-slate-50">$0</p>
          <ul className="mt-6 space-y-3">
            {['5 cron jobs', '100 executions/day', '7-day history', 'Email alerts', 'REST API'].map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                <Check className="h-4 w-4 text-green-400" />
                {f}
              </li>
            ))}
          </ul>
          <Link
            href="/signup"
            className="mt-8 block rounded-lg border border-slate-700 py-2.5 text-center text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
          >
            Start Free
          </Link>
        </div>

        {/* Pro */}
        <div className="relative rounded-xl border-2 border-violet-600 bg-slate-900/60 p-8">
          <span className="absolute -top-3 left-6 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-bold text-white">
            Popular
          </span>
          <h3 className="text-lg font-semibold text-slate-50">Pro</h3>
          <p className="mt-1 text-sm text-slate-400">For production apps</p>
          <p className="mt-4 text-4xl font-bold text-slate-50">
            {proPrice}<span className="text-lg font-normal text-slate-400">{proPeriod}</span>
          </p>
          <ul className="mt-6 space-y-3">
            {[
              'Unlimited cron jobs',
              '10,000 executions/day',
              '30-day history',
              'Priority email alerts',
              'Full REST API',
              'Custom headers & body',
              'Webhook notifications',
            ].map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                <Check className="h-4 w-4 text-violet-400" />
                {f}
              </li>
            ))}
          </ul>
          <Link
            href="/signup"
            className="mt-8 block rounded-lg bg-violet-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
          >
            Start Pro Trial
          </Link>
        </div>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────

export default function LandingPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <>
      <JsonLd />
      <div className="min-h-screen bg-[#0f172a] text-slate-50">
        {/* ── Sticky Nav ─────────────────────────── */}
        <nav className="sticky top-0 z-50 border-b border-slate-800 bg-[#0f172a]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <Link href="/" className="flex items-center gap-2">
              <Clock className="h-6 w-6 text-violet-400" />
              <span className="text-lg font-bold text-violet-400">CronKit</span>
            </Link>

            {/* Desktop nav */}
            <div className="hidden items-center gap-6 md:flex">
              <a href="#features" className="text-sm text-slate-400 hover:text-slate-200">Features</a>
              <a href="#pricing" className="text-sm text-slate-400 hover:text-slate-200">Pricing</a>
              <a href="#compare" className="text-sm text-slate-400 hover:text-slate-200">Compare</a>
              <Link
                href="/signup"
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
              >
                Start Free
              </Link>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 md:hidden"
              aria-label="Toggle menu"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Mobile menu */}
          {mobileNavOpen && (
            <div className="border-t border-slate-800 bg-[#0f172a] px-6 py-4 md:hidden">
              <div className="flex flex-col gap-3">
                <a href="#features" className="text-sm text-slate-400 hover:text-slate-200" onClick={() => setMobileNavOpen(false)}>Features</a>
                <a href="#pricing" className="text-sm text-slate-400 hover:text-slate-200" onClick={() => setMobileNavOpen(false)}>Pricing</a>
                <a href="#compare" className="text-sm text-slate-400 hover:text-slate-200" onClick={() => setMobileNavOpen(false)}>Compare</a>
                <Link
                  href="/signup"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
                  onClick={() => setMobileNavOpen(false)}
                >
                  Start Free
                </Link>
              </div>
            </div>
          )}
        </nav>

        {/* ── Hero ───────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-6 py-24 text-center md:py-32">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            Schedule Any{' '}
            <span className="text-violet-400">HTTP Endpoint</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
            Reliable cron job scheduling for your APIs. Set a cron expression, we handle the rest — retries, monitoring, and alerts included.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/signup"
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
            >
              Start Free <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              See Docs
            </a>
          </div>

          {/* Code snippet */}
          <div className="mx-auto mt-12 max-w-xl rounded-lg border border-slate-800 bg-slate-900 p-4 text-left">
            <div className="mb-2 flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-red-500" />
              <div className="h-3 w-3 rounded-full bg-yellow-500" />
              <div className="h-3 w-3 rounded-full bg-green-500" />
            </div>
            <pre className="overflow-x-auto font-mono text-sm text-slate-300">
              <code>{`curl -X POST https://api.cronkit.io/v1/jobs \\
  -H "Authorization: Bearer sk_live_..." \\
  -d '{
    "name": "Daily Report",
    "url": "https://api.you.com/report",
    "schedule": "0 9 * * *",
    "method": "POST",
    "retries": 3
  }'`}</code>
            </pre>
          </div>
        </section>

        {/* ── Features ───────────────────────────── */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="mb-4 text-center text-3xl font-bold">Everything You Need</h2>
          <p className="mb-12 text-center text-slate-400">
            Production-ready cron job scheduling, without the infrastructure headaches.
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Globe}
              title="Any HTTP Endpoint"
              description="Schedule GET, POST, PUT, DELETE, or PATCH requests to any publicly accessible URL."
            />
            <FeatureCard
              icon={Clock}
              title="Cron + Interval"
              description="Use standard cron expressions or simple intervals. Down to 1-minute resolution."
            />
            <FeatureCard
              icon={RotateCcw}
              title="Retry Logic"
              description="Automatic retries with exponential backoff. Configure up to 5 retry attempts per job."
            />
            <FeatureCard
              icon={History}
              title="Execution History"
              description="Full request/response logs for every execution. Up to 30 days of history on Pro."
            />
            <FeatureCard
              icon={Bell}
              title="Email Alerts"
              description="Get notified instantly when a job fails. Never miss a broken cron job again."
            />
            <FeatureCard
              icon={Code2}
              title="REST API"
              description="Create, update, and manage jobs programmatically with our full REST API."
            />
          </div>
        </section>

        {/* ── How It Works ───────────────────────── */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="mb-12 text-center text-3xl font-bold">How It Works</h2>
          <div className="grid gap-8 md:grid-cols-3">
            <StepCard
              step={1}
              icon={Zap}
              title="Create a Job"
              description="Enter your endpoint URL, choose a cron schedule, and configure retries and alerts."
            />
            <StepCard
              step={2}
              icon={Shield}
              title="We Execute It"
              description="CronKit sends HTTP requests on schedule with automatic retries and timeout handling."
            />
            <StepCard
              step={3}
              icon={BarChart3}
              title="Monitor Results"
              description="Track every execution with detailed logs, response data, and failure alerts."
            />
          </div>
        </section>

        {/* ── Comparison ─────────────────────────── */}
        <section id="compare" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="mb-4 text-center text-3xl font-bold">CronKit vs The Rest</h2>
          <p className="mb-12 text-center text-slate-400">
            See how CronKit stacks up against alternatives.
          </p>
          <ComparisonTable />
        </section>

        {/* ── Pricing ────────────────────────────── */}
        <section id="pricing" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="mb-4 text-center text-3xl font-bold">Simple Pricing</h2>
          <p className="mb-8 text-center text-slate-400">
            Start free, upgrade when you need more.
          </p>
          <PricingSection />
        </section>

        {/* ── Testimonials ───────────────────────── */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="mb-12 text-center text-3xl font-bold">Loved by Developers</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <Testimonial
              quote="CronKit replaced my janky cron setup on a $5 VPS. The retry logic alone saved me hours of debugging."
              name="Sarah Chen"
              role="Indie Hacker"
            />
            <Testimonial
              quote="We migrated 40+ cron jobs from our Kubernetes cluster. The execution history is a game-changer for debugging."
              name="Marcus Rivera"
              role="SRE at Fintech Startup"
            />
            <Testimonial
              quote="The API is clean and the pricing is fair. I use it for all my SaaS webhook scheduling."
              name="Emma Lindqvist"
              role="Full-stack Developer"
            />
          </div>
        </section>

        {/* ── Footer ─────────────────────────────── */}
        <footer className="border-t border-slate-800">
          <div className="mx-auto max-w-6xl px-6 py-12">
            <div className="grid gap-8 md:grid-cols-4">
              <div>
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-violet-400" />
                  <span className="font-bold text-violet-400">CronKit</span>
                </div>
                <p className="mt-3 text-sm text-slate-500">
                  Reliable HTTP cron job scheduling for developers.
                </p>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold text-slate-300">Product</h4>
                <ul className="space-y-2 text-sm text-slate-500">
                  <li><a href="#features" className="hover:text-slate-300">Features</a></li>
                  <li><a href="#pricing" className="hover:text-slate-300">Pricing</a></li>
                  <li><a href="#compare" className="hover:text-slate-300">Compare</a></li>
                  <li><Link href="/dashboard" className="hover:text-slate-300">Dashboard</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold text-slate-300">Company</h4>
                <ul className="space-y-2 text-sm text-slate-500">
                  <li><a href="#" className="hover:text-slate-300">Blog</a></li>
                  <li><a href="#" className="hover:text-slate-300">Docs</a></li>
                  <li><a href="#" className="hover:text-slate-300">Status</a></li>
                </ul>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold text-slate-300">Legal</h4>
                <ul className="space-y-2 text-sm text-slate-500">
                  <li><a href="#" className="hover:text-slate-300">Privacy Policy</a></li>
                  <li><a href="#" className="hover:text-slate-300">Terms of Service</a></li>
                </ul>
              </div>
            </div>
            <div className="mt-12 border-t border-slate-800 pt-6 text-center text-sm text-slate-600">
              &copy; {new Date().getFullYear()} CronKit. All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
