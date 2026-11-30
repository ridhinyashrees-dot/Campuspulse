import { CircleCheck, ClipboardList, Clock, Flame, MapPin, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ChartCard, StatusDonut, TrendChart } from '../components/charts.jsx'
import ComplaintList from '../components/ComplaintList.jsx'
import { Async, EmptyState, PageHeader, StatCard } from '../components/ui.jsx'
import useApi from '../hooks/useApi.js'

export default function AdminDashboard() {
  const analytics = useApi('/admin/analytics')
  const queue = useApi('/complaints?status=Pending&sort=priority&per_page=5')

  return (
    <>
      <PageHeader title="Operations dashboard" subtitle="Campus-wide issues, updated live.">
        <Link to="/admin/complaints" className="btn btn-primary"><ClipboardList className="size-4" />Manage complaints</Link>
      </PageHeader>
      <Async query={analytics}>
        {({ summary, trend, hotspots, hotspot_threshold: threshold }) => (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
              <StatCard label="Total" value={summary.total} icon={ClipboardList} />
              <StatCard label="Pending" value={summary.pending} icon={Clock} tone="bg-amber-50 text-amber-600" />
              <StatCard label="In progress" value={summary.in_progress} icon={Wrench} tone="bg-blue-50 text-blue-600" />
              <StatCard label="Resolved" value={summary.resolved} icon={CircleCheck} tone="bg-emerald-50 text-emerald-600" />
              <StatCard label="Open urgent" value={summary.open_urgent} icon={Flame} tone="bg-rose-50 text-rose-600" hint="High + Critical" />
            </div>
            <div className="mt-6 grid gap-6 xl:grid-cols-3">
              <ChartCard className="xl:col-span-2" title="30-day activity" subtitle="Reports submitted and resolved per day"><TrendChart data={trend} /></ChartCard>
              <ChartCard title="Status distribution"><StatusDonut data={summary.by_status} /></ChartCard>
            </div>
            <section className="card mt-6 p-5">
              <h2 className="font-semibold">Frequently reported locations</h2>
              <p className="text-xs text-slate-500">{threshold} or more reports in total</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {hotspots.filter((h) => h.frequent).slice(0, 4).map((spot) => (
                  <Link key={spot.name} to={`/admin/complaints?location=${encodeURIComponent(spot.name)}`} className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/40">
                    <p className="flex items-center gap-1.5 text-sm font-semibold"><MapPin className="size-4 shrink-0 text-indigo-600" />{spot.name}</p>
                    <p className="mt-2 text-2xl font-bold">{spot.total}<span className="ml-1 text-sm font-normal text-slate-500">reports</span></p>
                    <p className="text-xs text-slate-500">{spot.open} open · top category: {spot.top_category}</p>
                  </Link>
                ))}
                {!hotspots.some((h) => h.frequent) && <p className="text-sm text-slate-500">No hotspots yet.</p>}
              </div>
            </section>
          </>
        )}
      </Async>
      <section className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div><h2 className="font-semibold">Priority queue</h2><p className="text-xs text-slate-500">Pending complaints, most urgent first</p></div>
          <Link to="/admin/complaints?status=Pending&sort=priority" className="text-sm font-semibold text-indigo-600">View all</Link>
        </div>
        <Async query={queue}>
          {(data) => data.items.length ? <ComplaintList items={data.items} /> : <EmptyState title="Queue is clear" message="There are no pending complaints." />}
        </Async>
      </section>
    </>
  )
}
