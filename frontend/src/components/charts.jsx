import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { SERIES, STATUS_COLORS } from '../lib/format.js'
import { EmptyState } from './ui.jsx'

const AXIS = { fontSize: 12, fill: '#64748b' }
const TOOLTIP = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13, boxShadow: '0 10px 30px rgba(15,23,42,.10)' }
const CATEGORY_COLORS = ['#536dfe', '#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#f43f5e', '#0ea5e9', '#d946ef']

export function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <section className={`card min-w-0 p-5 ${className}`}>
      <h2 className="font-semibold">{title}</h2>
      {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function StatusDonut({ data }) {
  const total = data.reduce((sum, row) => sum + row.total, 0)
  if (!total) return <EmptyState title="No data yet" message="Charts appear once complaints exist." />
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-48 w-full sm:w-1/2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data.filter((d) => d.total)} dataKey="total" nameKey="name" innerRadius={52} outerRadius={80} stroke="#fff" strokeWidth={2}>
              {data.filter((d) => d.total).map((row) => <Cell key={row.name} fill={STATUS_COLORS[row.name]} />)}
            </Pie>
            <Tooltip contentStyle={TOOLTIP} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* The legend carries names and counts, so colour is never the only cue. */}
      <ul className="w-full space-y-2.5 text-sm sm:w-1/2">
        {data.map((row) => (
          <li key={row.name} className="flex items-center gap-2.5">
            <span className="size-3 rounded-sm" style={{ background: STATUS_COLORS[row.name] }} />
            <span className="text-slate-600">{row.name}</span>
            <span className="ml-auto font-semibold">{row.total}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Single-hue horizontal bars: readable even with long category or location names. */
export function RankBars({ data }) {
  const rows = data.filter((d) => d.total).sort((a, b) => b.total - a.total)
  if (!rows.length) return <EmptyState title="No data yet" message="Charts appear once complaints exist." />
  return (
    <div style={{ height: Math.max(160, rows.length * 34) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 32 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={128} tick={AXIS} axisLine={false} tickLine={false} interval={0} />
          <Tooltip contentStyle={TOOLTIP} cursor={{ fill: '#f1f5f9' }} />
          <Bar dataKey="total" name="Complaints" radius={[0, 7, 7, 0]} barSize={18}>
            {rows.map((row, index) => <Cell key={row.name} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />)}
            <LabelList dataKey="total" position="right" style={{ ...AXIS, fontWeight: 700 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const shortDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })

export function TrendChart({ data }) {
  return (
    <>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ left: -24, right: 8, top: 4 }}>
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDay} tick={AXIS} minTickGap={24} tickLine={false} />
            <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={TOOLTIP} labelFormatter={shortDay} />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            <Line type="linear" dataKey="reported" name="Reported" stroke={SERIES.reported} strokeWidth={2} dot={false} />
            <Line type="linear" dataKey="resolved" name="Resolved" stroke={SERIES.resolved} strokeWidth={2} dot={false} strokeDasharray="6 3" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="font-medium text-indigo-600">View as table (days with activity)</summary>
        <div className="mt-2 max-h-48 overflow-auto">
          <table className="w-full text-left">
            <thead><tr className="text-slate-500"><th className="py-1">Date (UTC)</th><th>Reported</th><th>Resolved</th></tr></thead>
            <tbody>
              {data.filter((d) => d.reported || d.resolved).map((d) => (
                <tr key={d.date} className="border-t border-slate-100"><td className="py-1">{shortDay(d.date)}</td><td>{d.reported}</td><td>{d.resolved}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}
