import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import AdminPanel from '../components/AdminPanel.jsx'
import AuthImage from '../components/AuthImage.jsx'
import { Async, PriorityBadge, StatusBadge } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import useApi from '../hooks/useApi.js'
import { formatDate, STATUS_COLORS } from '../lib/format.js'

function Detail({ label, value }) {
  return <div><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="mt-0.5 text-sm font-semibold break-words">{value}</dd></div>
}

export default function ComplaintDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const isAdmin = user.role === 'admin'
  const back = isAdmin ? '/admin/complaints' : '/complaints'
  const query = useApi(`/complaints/${encodeURIComponent(id)}`)

  return (
    <>
      <Link to={back} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"><ArrowLeft className="size-4" />Back to complaints</Link>
      <Async query={query}>
        {({ complaint }) => (
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <article className="card p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-slate-500">{complaint.reference}</span>
                  <StatusBadge status={complaint.status} />
                  <PriorityBadge priority={complaint.priority} />
                </div>
                <h1 className="mt-3 text-2xl font-bold tracking-tight break-words">{complaint.title}</h1>
                <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-slate-700">{complaint.description}</p>
                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
                  <Detail label="Category" value={complaint.category} />
                  <Detail label="Location" value={complaint.location} />
                  <Detail label="Room / landmark" value={complaint.location_detail || '—'} />
                  <Detail label="Reported" value={formatDate(complaint.created_at)} />
                  <Detail label="Last updated" value={formatDate(complaint.updated_at)} />
                  <Detail label="Assigned to" value={complaint.staff_name ? `${complaint.staff_name} (${complaint.staff_department})` : 'Not yet assigned'} />
                  {isAdmin && <Detail label="Student" value={`${complaint.student_name} (${complaint.student_number})`} />}
                  {isAdmin && <Detail label="Student email" value={complaint.student_email} />}
                </dl>
                {complaint.resolution_note && (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-semibold">Resolution note</p>
                    <p className="mt-1 text-sm break-words whitespace-pre-wrap text-slate-700">{complaint.resolution_note}</p>
                  </div>
                )}
                {complaint.images.length > 0 && (
                  <div className="mt-6 grid gap-3 sm:grid-cols-3">{complaint.images.map((image) => <AuthImage key={image.id} image={image} />)}</div>
                )}
              </article>
              <section className="card p-5 sm:p-7">
                <h2 className="font-semibold">Timeline</h2>
                <ol className="mt-5 space-y-5 border-l-2 border-slate-100 pl-5">
                  {[...complaint.history].reverse().map((entry) => (
                    <li key={entry.id} className="relative">
                      <span className="absolute top-1 -left-[27px] size-3 rounded-full ring-4 ring-white" style={{ background: STATUS_COLORS[entry.new_status] }} />
                      <p className="text-sm font-semibold">{entry.old_status === entry.new_status ? 'Update posted' : entry.new_status}</p>
                      {entry.note && <p className="mt-0.5 text-sm break-words text-slate-600">{entry.note}</p>}
                      <p className="mt-1 text-xs text-slate-400">{entry.changed_by_name} · {formatDate(entry.created_at)}</p>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
            {isAdmin
              ? <AdminPanel key={complaint.id} complaint={complaint} onSaved={query.reload} />
              : (
                <aside className="card p-5">
                  <h2 className="font-semibold">Tracking</h2>
                  <p className="mt-2 text-sm text-slate-600">This page updates automatically when the campus team changes your complaint.</p>
                  <div className="mt-4"><StatusBadge status={complaint.status} /></div>
                </aside>
              )}
          </div>
        )}
      </Async>
    </>
  )
}
