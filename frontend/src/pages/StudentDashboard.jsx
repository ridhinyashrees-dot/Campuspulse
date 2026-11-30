import { CircleCheck, CirclePlus, ClipboardList, Clock, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ChartCard, RankBars, StatusDonut } from '../components/charts.jsx'
import ComplaintList from '../components/ComplaintList.jsx'
import { Async, EmptyState, PageHeader, StatCard } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import useApi from '../hooks/useApi.js'

const ReportButton = () => <Link to="/complaints/new" className="btn btn-primary"><CirclePlus className="size-4" />Report an issue</Link>

export default function StudentDashboard() {
  const { user } = useAuth()
  const stats = useApi('/stats')
  const recent = useApi('/complaints?sort=updated&per_page=5')

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="Here is the latest on the issues you reported."><ReportButton /></PageHeader>
      <Async query={stats}>
        {(data) => (
          <>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatCard label="Total reports" value={data.total} icon={ClipboardList} />
              <StatCard label="Pending" value={data.pending} icon={Clock} tone="bg-amber-50 text-amber-600" />
              <StatCard label="In progress" value={data.in_progress} icon={Wrench} tone="bg-blue-50 text-blue-600" />
              <StatCard label="Resolved" value={data.resolved} icon={CircleCheck} tone="bg-emerald-50 text-emerald-600" />
            </div>
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <ChartCard title="Status overview"><StatusDonut data={data.by_status} /></ChartCard>
              <ChartCard title="Reports by category"><RankBars data={data.by_category} /></ChartCard>
            </div>
          </>
        )}
      </Async>
      <section className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Recently updated</h2>
          <Link to="/complaints" className="text-sm font-semibold text-indigo-600">View all</Link>
        </div>
        <Async query={recent}>
          {(data) => data.items.length
            ? <ComplaintList items={data.items} />
            : <EmptyState title="No complaints yet" message="Spotted something broken? Send your first report." action={<ReportButton />} />}
        </Async>
      </section>
    </>
  )
}
