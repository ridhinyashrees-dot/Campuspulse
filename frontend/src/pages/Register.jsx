import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { Field } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

const FIELDS = [
  { key: 'name', label: 'Full name', autoComplete: 'name', minLength: 2, maxLength: 80 },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 120 },
  { key: 'student_id', label: 'Student ID', minLength: 4, maxLength: 20, hint: 'For example CS2025001' },
  { key: 'department', label: 'Department', minLength: 2, maxLength: 80 },
  { key: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 8, maxLength: 128, hint: 'At least 8 characters with a letter and a number.' },
  { key: 'confirm', label: 'Confirm password', type: 'password', autoComplete: 'new-password', maxLength: 128 },
]

export default function Register() {
  const { register } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState(Object.fromEntries(FIELDS.map((f) => [f.key, ''])))
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setMessage('')
    if (form.password !== form.confirm) {
      setErrors({ confirm: 'Passwords do not match.' })
      return
    }
    setErrors({})
    setBusy(true)
    const { confirm: _confirm, ...body } = form
    try {
      await register(body)
      toast.success('Account created', 'Welcome to CampusPulse.')
    } catch (error) {
      setErrors(error.fields || {})
      setMessage(error.message)
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Student registration. Admin accounts are set up by the institution.">
      <form onSubmit={submit} className="mt-6 space-y-4">
        {message && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{message}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(({ key, label, hint, type = 'text', ...rest }) => (
            <Field key={key} label={label} error={errors[key]} hint={hint}>
              <input className="input" type={type} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...rest} />
            </Field>
          ))}
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy && <LoaderCircle className="size-4 animate-spin" />}Create account</button>
        <p className="text-center text-sm text-slate-500">Already registered? <Link className="font-semibold text-indigo-600" to="/login">Sign in</Link></p>
      </form>
    </AuthShell>
  )
}
