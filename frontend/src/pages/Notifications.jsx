import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useLive } from '../context/LiveContext.jsx'
import { formatDate } from '../lib/format.js'

export default function Notifications() {
  const { user } = useAuth()
  const { inbox, readOne, readAll, refresh } = useLive()
  const base = user.role === 'admin' ? '/admin/complaints' : '/complaints'

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Notifications" subtitle={`${inbox.unread} unread · latest 100 shown`}>
        <button type="button" className="btn btn-ghost" onClick={readAll} disabled={!inbox.unread}>Mark all as read</button>
      </PageHeader>
      {inbox.error && <div className="mb-4"><ErrorState message={inbox.error} onRetry={refresh} /></div>}
      <div className="card overflow-hidden">
        {inbox.loading ? <Spinner /> : inbox.items.length ? (
          <ul className="divide-y divide-slate-100">
            {inbox.items.map((note) => (
              <li key={note.id} className={`flex gap-4 px-5 py-4 ${note.is_read ? '' : 'bg-indigo-50/60'}`}>
                <Bell className="mt-1 size-5 shrink-0 text-indigo-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{note.title}{!note.is_read && <span className="ml-2 text-xs text-indigo-600">New</span>}</p>
                  <p className="mt-0.5 text-sm break-words text-slate-600">{note.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span className="text-slate-400">{formatDate(note.created_at)}</span>
                    {note.complaint_id && <Link className="font-semibold text-indigo-600" to={`${base}/${note.complaint_id}`} onClick={() => !note.is_read && readOne(note.id)}>View complaint</Link>}
                    {!note.is_read && <button type="button" className="font-semibold text-slate-500" onClick={() => readOne(note.id)}>Mark as read</button>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : !inbox.error && <EmptyState title="No notifications" message="Updates about complaints will appear here." />}
      </div>
    </div>
  )
}
