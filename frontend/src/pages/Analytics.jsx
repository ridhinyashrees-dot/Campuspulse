import { CircleCheck, ClipboardList, Flame, Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ChartCard, RankBars, StatusDonut, TrendChart } from '../components/charts.jsx'
import { Async, PageHeader, StatCard } from '../components/ui.jsx'
import useApi from '../hooks/useApi.js'
import { formatHours } from '../lib/format.js'

export default function Analytics() {
  const query = useApi('/admin/analytics')
  return (
    <>
      <PageHeader title="Analytics" subtitle="Complaint statistics across the campus." />
      <Async query={query}>
        {(data) => (
          <>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatCard label="Total complaints" value={data.summary.total} icon={ClipboardList} />
              <StatCard label="Resolution rate" value={`${data.resolution_rate}%`} icon={CircleCheck} tone="bg-emerald-50 text-emerald-600" hint="Excludes rejected" />
              <StatCard label="Avg. resolution time" value={formatHours(data.avg_resolution_hours)} icon={Timer} tone="bg-blue-50 text-blue-600" />
              <StatCard label="Open urgent" value={data.summary.open_urgent} icon={Flame} tone="bg-rose-50 text-rose-600" hint="High + Critical" />
            </div>
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <ChartCard className="lg:col-span-2" title="30-day activity" subtitle="Daily totals (UTC)"><TrendChart data={data.trend} /></ChartCard>
              <ChartCard title="By status"><StatusDonut data={data.summary.by_status} /></ChartCard>
              <ChartCard title="By priority"><RankBars data={data.summary.by_priority} /></ChartCard>
              <ChartCard title="By category"><RankBars data={data.summary.by_category} /></ChartCard>
              <ChartCard title="By location"><RankBars data={data.summary.by_location} /></ChartCard>
            </div>
            <section className="card mt-6 overflow-hidden">
              <div className="px-5 py-4">
                <h2 className="font-semibold">Location hotspots</h2>
                <p className="text-xs text-slate-500">“Frequent” means {data.hotspot_threshold} or more reports. Select a location to see its complaints.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr>{['Location', 'Reports', 'Open', 'High / Critical', 'Top category', 'Flag'].map((h) => <th key={h} className="px-5 py-3">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.hotspots.map((spot) => (
                      <tr key={spot.name}>
                        <td className="px-5 py-3 font-semibold"><Link className="text-indigo-700 hover:underline" to={`/admin/complaints?location=${encodeURIComponent(spot.name)}`}>{spot.name}</Link></td>
                        <td className="px-5 py-3">{spot.total}</td>
                        <td className="px-5 py-3">{spot.open}</td>
                        <td className="px-5 py-3">{spot.urgent}</td>
                        <td className="px-5 py-3">{spot.top_category}</td>
                        <td className="px-5 py-3">{spot.frequent && <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"><Flame className="size-3.5" />Frequent</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </Async>
    </>
  )
}
