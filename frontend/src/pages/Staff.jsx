
import { useState } from 'react'
import { Plus, Wrench, X, LoaderCircle, Users } from 'lucide-react'
import { Async, EmptyState, PageHeader } from '../components/ui.jsx'
import useApi from '../hooks/useApi.js'
import { api } from '../lib/api.js'
import { useToast } from '../context/ToastContext.jsx'

export default function Staff() {
  const query = useApi('/admin/staff')
  const toast = useToast()

  const [showForm, setShowForm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    department: '',
  })
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      await api('/admin/staff', {
        method: 'POST',
        body: form,
      })

      toast.success('Staff added', 'New staff member created successfully.')
      setForm({ name: '', email: '', department: '' })
      setShowForm(false)
      query.reload()
    } catch (err) {
      setError(err.message || 'Unable to add staff.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Maintenance staff"
          subtitle="Manage your maintenance team and monitor their current workload."
        />

        <button
          onClick={() => setShowForm(!showForm)}
          className="btn btn-primary"
        >
          {showForm ? <X className="size-4" /> : <Plus className="size-4" />}
          {showForm ? 'Close' : 'Add Staff'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card mt-5 space-y-4 p-5">
          <div>
            <h2 className="text-lg font-semibold">Add Maintenance Staff</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter the details of your new team member.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-1 text-sm font-medium">
              Full name
              <input
                className="input"
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter staff name"
              />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Email
              <input
                className="input"
                type="email"
                required
                maxLength={120}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="staff@example.com"
              />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Department
              <input
                className="input"
                required
                minLength={2}
                maxLength={80}
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g. Electrical"
              />
            </label>
          </div>

          <button type="submit" disabled={busy} className="btn btn-primary">
            {busy && <LoaderCircle className="size-4 animate-spin" />}
            {busy ? 'Adding...' : 'Save Staff'}
          </button>
        </form>
      )}

      <Async query={query}>
        {({ items }) => items.length ? (
          <>
            <div className="mb-4 mt-6 flex items-center gap-2 text-sm text-slate-500">
              <Users className="size-4" />
              {items.length} team member{items.length !== 1 ? 's' : ''}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((person) => (
                <article key={person.id} className="card p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Wrench className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-semibold">{person.name}</h2>
                      <p className="text-sm text-slate-500">{person.department}</p>
                    </div>
                  </div>

                  <p className="mt-3 truncate text-xs text-slate-500">
                    {person.email}
                  </p>

                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[
                      ['Active', person.active],
                      ['Resolved', person.resolved],
                      ['Total', person.total],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-slate-50 py-2">
                        <dd className="text-xl font-bold">{value}</dd>
                        <dt className="text-xs text-slate-500">{label}</dt>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="card mt-6">
            <EmptyState
              title="No staff members yet"
              message="Add your first maintenance team member using the Add Staff button."
            />
          </div>
        )}
      </Async>
    </>
  )
}
