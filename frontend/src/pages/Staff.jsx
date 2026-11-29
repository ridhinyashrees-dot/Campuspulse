import { Wrench } from 'lucide-react'
import { Async, EmptyState, PageHeader } from '../components/ui.jsx'
import useApi from '../hooks/useApi.js'

export default function Staff() {
  const query = useApi('/admin/staff')
  return (
    <>
      <PageHeader title="Maintenance staff" subtitle="Current workload. Assign staff from a complaint's detail page." />
      <Async query={query}>
        {({ items }) => items.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((person) => (
              <article key={person.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Wrench className="size-5" /></span>
                  <div className="min-w-0"><h2 className="font-semibold">{person.name}</h2><p className="text-sm text-slate-500">{person.department}</p></div>
                </div>
                <p className="mt-3 truncate text-xs text-slate-500">{person.email}</p>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[['Active', person.active], ['Resolved', person.resolved], ['Total', person.total]].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-slate-50 py-2"><dd className="text-xl font-bold">{value}</dd><dt className="text-xs text-slate-500">{label}</dt></div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        ) : <div className="card"><EmptyState title="No staff yet" message="Run the database initialisation script to load demo staff." /></div>}
      </Async>
    </>
  )
}
