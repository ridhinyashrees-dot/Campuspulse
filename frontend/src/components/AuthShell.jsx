import { Bell, ChartColumn, MapPin } from 'lucide-react'
import Brand from './Brand.jsx'

const POINTS = [
  { Icon: MapPin, title: 'Report in a minute', text: 'Add a location, a priority and photos of the problem.' },
  { Icon: Bell, title: 'Follow every step', text: 'Status changes reach you live, with a full timeline.' },
  { Icon: ChartColumn, title: 'Fix what matters first', text: 'Admins see urgent issues and repeat hotspots.' },
]

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="auth-panel relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-12 lg:flex">
        <Brand light />
        <div>
          <h2 className="max-w-md text-4xl leading-tight font-bold tracking-tight text-white">A better campus starts with one report.</h2>
          <ul className="mt-10 space-y-6">
            {POINTS.map(({ Icon, title: heading, text }) => (
              <li key={heading} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10"><Icon className="size-5 text-indigo-200" /></span>
                <div><p className="font-semibold text-white">{heading}</p><p className="text-sm text-indigo-200">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-indigo-300">Real-Time Campus Issue Reporting and Tracking System</p>
      </div>
      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="auth-form-card">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  )
}
