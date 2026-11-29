import { useEffect, useState } from 'react'
import {
  Bell, ChartColumn, CirclePlus, ClipboardList, LayoutDashboard, LogOut, Menu, Users, Wifi, WifiOff, X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useLive } from '../context/LiveContext.jsx'
import { timeAgo } from '../lib/format.js'
import Brand from './Brand.jsx'

const LINKS = {
  student: [
    { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { to: '/complaints', label: 'My complaints', Icon: ClipboardList, end: true },
    { to: '/complaints/new', label: 'Report an issue', Icon: CirclePlus },
    { to: '/notifications', label: 'Notifications', Icon: Bell },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', Icon: LayoutDashboard, end: true },
    { to: '/admin/complaints', label: 'All complaints', Icon: ClipboardList },
    { to: '/admin/analytics', label: 'Analytics', Icon: ChartColumn },
    { to: '/admin/staff', label: 'Maintenance staff', Icon: Users },
    { to: '/admin/notifications', label: 'Notifications', Icon: Bell },
  ],
}

const CONNECTION = {
  live: { label: 'Live', tone: 'bg-emerald-50 text-emerald-700', Icon: Wifi },
  connecting: { label: 'Connecting…', tone: 'bg-slate-100 text-slate-600', Icon: Wifi },
  offline: { label: 'Offline', tone: 'bg-amber-100 text-amber-900', Icon: WifiOff },
}

function NotificationBell({ path }) {
  const { inbox, readOne, readAll } = useLive()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])
  const base = user.role === 'admin' ? '/admin/complaints' : '/complaints'

  return (
    <div className="relative" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Notifications, ${inbox.unread} unread`} className="relative rounded-xl border border-slate-200 bg-white p-2.5 hover:bg-slate-50">
        <Bell className="size-5 text-slate-600" />
        {inbox.unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[11px] leading-5 font-bold text-white">{inbox.unread > 99 ? '99+' : inbox.unread}</span>
        )}
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close notifications" className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />
          <div className="card animate-in fixed top-16 right-4 left-4 z-20 overflow-hidden shadow-xl sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-2 sm:w-96">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="font-semibold">Notifications</p>
              <button type="button" onClick={readAll} disabled={!inbox.unread} className="text-xs font-semibold text-indigo-600 disabled:text-slate-300">Mark all read</button>
            </div>
            <ul className="max-h-96 divide-y divide-slate-100 overflow-auto">
              {inbox.items.slice(0, 6).map((note) => (
                <li key={note.id}>
                  <Link to={note.complaint_id ? `${base}/${note.complaint_id}` : path} onClick={() => { setOpen(false); if (!note.is_read) readOne(note.id) }} className={`block px-4 py-3 hover:bg-slate-50 ${note.is_read ? '' : 'bg-indigo-50/60'}`}>
                    <p className="text-sm font-semibold">{note.title}</p>
                    <p className="line-clamp-2 text-xs text-slate-600">{note.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{timeAgo(note.created_at)}</p>
                  </Link>
                </li>
              ))}
              {!inbox.items.length && <li className="px-4 py-8 text-center text-sm text-slate-500">{inbox.error || (inbox.loading ? 'Loading…' : 'You are all caught up.')}</li>}
            </ul>
            <Link to={path} onClick={() => setOpen(false)} className="block border-t border-slate-100 py-3 text-center text-sm font-semibold text-indigo-600 hover:bg-slate-50">View all</Link>
          </div>
        </>
      )}
    </div>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const { connection, refresh } = useLive()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0) }, [location.pathname])

  const status = CONNECTION[connection]
  const notificationsPath = user.role === 'admin' ? '/admin/notifications' : '/notifications'

  return (
    <div className="min-h-screen lg:pl-64">
      {menuOpen && <button type="button" aria-label="Close menu" className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={() => setMenuOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 p-4 transition-all duration-200 lg:visible lg:translate-x-0 ${menuOpen ? 'translate-x-0' : 'invisible -translate-x-full'}`}>
        <div className="flex items-center justify-between px-2 py-2">
          <Brand light />
          <button type="button" className="text-slate-400 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
        </div>
        <p className="mt-6 mb-2 px-3 text-xs font-semibold tracking-wider text-slate-500 uppercase">{user.role === 'admin' ? 'Administration' : 'Student portal'}</p>
        <nav className="flex-1 space-y-1">
          {LINKS[user.role].map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}>
              <Icon className="size-5" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="rounded-2xl bg-slate-900 p-3">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-slate-400">{user.email}</p>
          <button type="button" onClick={logout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"><LogOut className="size-4" />Sign out</button>
        </div>
      </aside>

      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
        <button type="button" className="rounded-xl border border-slate-200 p-2.5 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
        <p className="hidden text-sm text-slate-500 sm:block">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <span className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${status.tone}`} role="status"><status.Icon className="size-3.5" />{status.label}</span>
        <NotificationBell path={notificationsPath} />
      </header>

      {connection === 'offline' && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 sm:px-8">
          Live updates are unavailable. Reconnecting automatically and refreshing periodically.{' '}
          <button type="button" className="font-semibold underline" onClick={refresh}>Refresh now</button>
        </div>
      )}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
    </div>
  )
}
