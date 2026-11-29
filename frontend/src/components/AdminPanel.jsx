import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { useLive } from '../context/LiveContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import useApi from '../hooks/useApi.js'
import useMeta from '../hooks/useMeta.js'
import { api } from '../lib/api.js'
import { Field, Select } from './ui.jsx'

export default function AdminPanel({ complaint, onSaved }) {
  const meta = useMeta()
  const staff = useApi('/admin/staff')
  const toast = useToast()
  const { refresh } = useLive()
  // The draft holds only fields the admin changed, so live updates never overwrite edits.
  const [draft, setDraft] = useState({})
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const status = draft.status ?? complaint.status
  const priority = draft.priority ?? complaint.priority
  const staffId = 'staff_id' in draft ? draft.staff_id : complaint.staff_id
  const statusChanged = status !== complaint.status
  const note = draft.resolution_note ?? (statusChanged ? '' : complaint.resolution_note)
  const closing = status === 'Resolved' || status === 'Rejected'

  function set(key, value) {
    setDraft((old) => {
      const next = { ...old, [key]: value }
      const original = key === 'comment' ? '' : complaint[key]
      if (value === original && key !== 'resolution_note') delete next[key]
      return next
    })
    setErrors({})
  }

  const body = { ...draft }
  if (body.resolution_note === complaint.resolution_note && !statusChanged) delete body.resolution_note
  if (statusChanged && closing) body.resolution_note = note
  if (!body.comment?.trim()) delete body.comment
  const dirty = Object.keys(body).length > 0

  async function submit(event) {
    event.preventDefault()
    if (statusChanged && closing && !note.trim()) {
      setErrors({ resolution_note: `A resolution note is required when marking an issue ${status}.` })
      return
    }
    setBusy(true)
    try {
      await api(`/admin/complaints/${complaint.id}`, { method: 'PATCH', body })
      setDraft({})
      toast.success('Complaint updated', `${complaint.reference} was saved.`)
      onSaved()
      refresh()
    } catch (error) {
      setErrors(error.fields || {})
      toast.error('Update failed', error.message)
    } finally {
      setBusy(false)
    }
  }

  const staffOptions = (staff.data?.items || []).map((s) => ({ value: String(s.id), label: `${s.name} — ${s.department} (${s.active} active)` }))

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <h2 className="font-semibold">Manage complaint</h2>
      <Field label="Status" error={errors.status}><Select options={meta?.statuses || [complaint.status]} value={status} onChange={(e) => set('status', e.target.value)} /></Field>
      <Field label="Priority" error={errors.priority}><Select options={meta?.priorities || [complaint.priority]} value={priority} onChange={(e) => set('priority', e.target.value)} /></Field>
      <Field label="Assigned staff" error={errors.staff_id || staff.error?.message}>
        <Select placeholder="Unassigned" options={staffOptions} disabled={!staff.data} value={staff.data && staffId ? String(staffId) : ''} onChange={(e) => set('staff_id', e.target.value ? Number(e.target.value) : null)} />
      </Field>
      <Field label={`Resolution note${closing ? ' (required)' : ''}`} error={errors.resolution_note} hint="Visible to the student.">
        <textarea className="input min-h-24" maxLength={1000} value={note} onChange={(e) => set('resolution_note', e.target.value)} />
      </Field>
      <Field label="Timeline comment (optional)" error={errors.comment}>
        <textarea className="input min-h-16" maxLength={500} value={draft.comment || ''} onChange={(e) => set('comment', e.target.value)} placeholder="e.g. Technician will visit tomorrow." />
      </Field>
      <div className="flex gap-3">
        <button className="btn btn-primary flex-1" disabled={busy || !dirty}>{busy && <LoaderCircle className="size-4 animate-spin" />}Save changes</button>
        <button type="button" className="btn btn-ghost" disabled={busy || !Object.keys(draft).length} onClick={() => { setDraft({}); setErrors({}) }}>Reset</button>
      </div>
    </form>
  )
}
