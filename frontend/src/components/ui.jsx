import { CircleCheck, CircleX, Clock, Inbox, LoaderCircle, TriangleAlert, Wrench } from 'lucide-react'

export function Spinner({ label = 'Loading…', className = 'py-16' }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${className}`}>
      <LoaderCircle className="size-7 animate-spin text-indigo-600" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="rounded-2xl bg-slate-100 p-4"><Inbox className="size-7 text-slate-400" /></div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="card flex flex-col items-center px-6 py-10 text-center">
      <TriangleAlert className="size-8 text-rose-500" />
      <p className="mt-3 text-sm text-slate-700">{message}</p>
      {onRetry && <button type="button" className="btn btn-ghost mt-4" onClick={onRetry}>Try again</button>}
    </div>
  )
}

/** Shows loading / error states until data exists, then renders children(data). */
export function Async({ query, children }) {
  if (query.data) {
    return (
      <>
        {query.error && (
          <div role="alert" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Showing saved data. {query.error.message}{' '}
            <button type="button" className="font-semibold underline" onClick={query.reload}>Retry</button>
          </div>
        )}
        {children(query.data)}
      </>
    )
  }
  if (query.error) return <ErrorState message={query.error.message} onRetry={query.reload} />
  return <Spinner />
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

const STATUS_STYLES = {
  Pending: { Icon: Clock, tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  'In Progress': { Icon: Wrench, tone: 'bg-blue-50 text-blue-800 ring-blue-200' },
  Resolved: { Icon: CircleCheck, tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  Rejected: { Icon: CircleX, tone: 'bg-rose-50 text-rose-800 ring-rose-200' },
}
const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700',
  Medium: 'bg-sky-100 text-sky-800',
  High: 'bg-orange-100 text-orange-800',
  Critical: 'bg-red-600 text-white',
}
const BADGE = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap'

export function StatusBadge({ status }) {
  const { Icon, tone } = STATUS_STYLES[status]
  return <span className={`${BADGE} ring-1 ${tone}`}><Icon className="size-3.5" />{status}</span>
}

export function PriorityBadge({ priority }) {
  return <span className={`${BADGE} ${PRIORITY_STYLES[priority]}`}>{priority}</span>
}

export function StatCard({ label, value, icon: Icon, tone = 'bg-indigo-50 text-indigo-600', hint }) {
  const accent = tone.includes('amber') ? 'amber'
    : tone.includes('blue') ? 'blue'
      : tone.includes('emerald') ? 'emerald'
        : tone.includes('rose') ? 'rose' : 'indigo'
  return (
    <div className={`stat-card stat-card-${accent} card p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-slate-600">{label}</p>
        <span className={`stat-card-icon rounded-2xl p-3 ${tone}`}><Icon className="size-5" /></span>
      </div>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs font-medium text-slate-500">{hint}</p>}
      <div className="stat-card-track"><span /></div>
    </div>
  )
}

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1.5 block text-xs font-medium text-rose-600">{error}</span>
        : hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

export function Select({ options, placeholder, ...props }) {
  return (
    <select className="input" {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => {
        const { value, label } = typeof option === 'string' ? { value: option, label: option } : option
        return <option key={value} value={value}>{label}</option>
      })}
    </select>
  )
}
