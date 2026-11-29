import { ChevronRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { timeAgo } from '../lib/format.js'
import { PriorityBadge, StatusBadge } from './ui.jsx'

/** One responsive row layout that works from phone to desktop. */
export default function ComplaintList({ items }) {
  const { user } = useAuth()
  const isAdmin = user.role === 'admin'
  const base = isAdmin ? '/admin/complaints' : '/complaints'
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => (
        <li key={item.id}>
          <Link to={`${base}/${item.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-500">{item.reference}</span>
                <PriorityBadge priority={item.priority} />
                <span className="sm:hidden"><StatusBadge status={item.status} /></span>
              </div>
              <p className="mt-1 truncate font-semibold">{item.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{item.location}</span>
                <span>{item.category}</span>
                <span>{timeAgo(item.created_at)}</span>
                {isAdmin && <span>by {item.student_name}</span>}
                {isAdmin && <span>{item.staff_name ? `Assigned: ${item.staff_name}` : 'Unassigned'}</span>}
              </p>
            </div>
            <span className="hidden sm:block"><StatusBadge status={item.status} /></span>
            <ChevronRight className="size-5 shrink-0 text-slate-300" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
