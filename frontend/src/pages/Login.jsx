import { useState } from 'react'
import { Eye, EyeOff, GraduationCap, LoaderCircle, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { Field } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const ROLES = [
  { value: 'student', label: 'Student', Icon: GraduationCap },
  { value: 'admin', label: 'Admin', Icon: ShieldCheck },
]

export default function Login() {
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '', role: 'student' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [reveal, setReveal] = useState(false)
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })
  const fillDemoAdmin = () => setForm({
    email: 'admin@campuspulse.edu',
    password: 'CampusAdmin#2026',
    role: 'admin',
  })

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      await login(form) // GuestOnly (App.jsx) redirects once the user is set
    } catch (error) {
      setErrors(error.fields || {})
      setMessage(error.message)
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to report and track campus issues.">
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1" role="group" aria-label="Account type">
          {ROLES.map(({ value, label, Icon }) => (
            <button key={value} type="button" aria-pressed={form.role === value} onClick={() => setForm({ ...form, role: value })} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${form.role === value ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}>
              <Icon className="size-4" />{label}
            </button>
          ))}
        </div>
        {form.role === 'admin' && (
          <div className="demo-access space-y-2">
            <div>
              <p className="text-sm font-semibold text-indigo-950">Local demo administrator</p>
              <p className="mt-0.5 text-xs text-slate-600">Use the preloaded demo account to explore the admin dashboard.</p>
            </div>
            <div className="space-y-1 text-xs">
              <p><span className="font-medium text-slate-600">Email:</span> <code>admin@campuspulse.edu</code></p>
              <p><span className="font-medium text-slate-600">Password:</span> <code>CampusAdmin#2026</code></p>
            </div>
            <button type="button" onClick={fillDemoAdmin} className="btn btn-ghost w-full border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50">
              Fill demo admin login
            </button>
          </div>
        )}
        {message && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{message}</p>}
        <Field label="Email" error={errors.email}>
          <input className="input" type="email" required autoComplete="username" value={form.email} onChange={update('email')} placeholder="you@student.campuspulse.edu" />
        </Field>
        <Field label="Password" error={errors.password}>
          <span className="relative block">
            <input className="input pr-11" type={reveal ? 'text' : 'password'} required maxLength={128} autoComplete="current-password" value={form.password} onChange={update('password')} />
            <button type="button" onClick={() => setReveal(!reveal)} aria-label={reveal ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-3 text-slate-400">
              {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </span>
        </Field>
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy && <LoaderCircle className="size-4 animate-spin" />}Sign in as {form.role}
        </button>
        <p className="text-center text-sm text-slate-500">New student? <Link className="font-semibold text-indigo-600" to="/register">Create an account</Link></p>
      </form>
    </AuthShell>
  )
}
