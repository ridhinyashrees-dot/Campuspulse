import { useEffect, useState } from 'react'
import { ImagePlus, LoaderCircle, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Async, Field, PageHeader, Select } from '../components/ui.jsx'
import { useLive } from '../context/LiveContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import useApi from '../hooks/useApi.js'
import { api } from '../lib/api.js'

const MAX_FILES = 3
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const EMPTY = { title: '', description: '', category: '', location: '', location_detail: '', priority: 'Medium' }

function Preview({ file, onRemove }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return (
    <div className="relative">
      {url && <img src={url} alt={`Preview of ${file.name}`} className="h-28 w-full rounded-xl border border-slate-200 object-cover" />}
      <button type="button" onClick={onRemove} aria-label={`Remove ${file.name}`} className="absolute top-2 right-2 rounded-lg bg-white/95 p-1.5 text-rose-600 shadow"><Trash2 className="size-4" /></button>
    </div>
  )
}

export default function NewComplaint() {
  const meta = useApi('/meta')
  const { refresh } = useLive()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [files, setFiles] = useState([])
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  function addFiles(event) {
    const picked = Array.from(event.target.files)
    event.target.value = ''
    let problem = ''
    const valid = picked.filter((file) => {
      if (!TYPES.includes(file.type)) problem = 'Only JPG, PNG and WEBP images are allowed.'
      else if (file.size > MAX_BYTES) problem = 'Each image must be 5 MB or smaller.'
      else return true
      return false
    })
    if (files.length + valid.length > MAX_FILES) problem = `You can upload up to ${MAX_FILES} images.`
    setFiles([...files, ...valid].slice(0, MAX_FILES))
    setErrors({ ...errors, images: problem })
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    const body = new FormData()
    Object.entries(form).forEach(([key, value]) => body.append(key, value))
    files.forEach((file) => body.append('images', file))
    try {
      const { complaint } = await api('/complaints', { method: 'POST', body })
      toast.success('Complaint submitted', `Your reference is ${complaint.reference}.`)
      refresh()
      navigate(`/complaints/${complaint.id}`)
    } catch (error) {
      setErrors(error.fields || {})
      toast.error('Could not submit', error.message)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Report an issue" subtitle="Clear details help the maintenance team act faster." />
      <Async query={meta}>
        {(options) => (
          <form onSubmit={submit} className="card space-y-5 p-5 sm:p-8">
            <Field label="Title" error={errors.title} hint="A short summary (5–120 characters).">
              <input className="input" required minLength={5} maxLength={120} value={form.title} onChange={update('title')} placeholder="e.g. Ceiling fan not working" />
            </Field>
            <Field label="Description" error={errors.description} hint={`${form.description.length}/2000 characters (minimum 15)`}>
              <textarea className="input min-h-32" required minLength={15} maxLength={2000} value={form.description} onChange={update('description')} placeholder="What is wrong, since when, and who is affected?" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Category" error={errors.category}><Select required placeholder="Select a category" options={options.categories} value={form.category} onChange={update('category')} /></Field>
              <Field label="Priority" error={errors.priority} hint="Use Critical only for safety hazards."><Select options={options.priorities} value={form.priority} onChange={update('priority')} /></Field>
              <Field label="Location" error={errors.location}><Select required placeholder="Select a location" options={options.locations} value={form.location} onChange={update('location')} /></Field>
              <Field label="Room or landmark (optional)" error={errors.location_detail}><input className="input" maxLength={120} value={form.location_detail} onChange={update('location_detail')} placeholder="e.g. Room 204" /></Field>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Photos (optional)</p>
              {files.length < MAX_FILES && (
                <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 px-4 py-7 text-center focus-within:border-indigo-500 hover:border-indigo-400 hover:bg-indigo-50/40">
                  <ImagePlus className="size-7 text-indigo-500" />
                  <span className="mt-2 text-sm font-semibold">Choose images</span>
                  <span className="text-xs text-slate-500">JPG, PNG or WEBP · up to {MAX_FILES} files · 5 MB each</span>
                  <input type="file" className="sr-only" accept={TYPES.join(',')} multiple onChange={addFiles} />
                </label>
              )}
              {errors.images && <p role="alert" className="mt-2 text-xs font-medium text-rose-600">{errors.images}</p>}
              <div className="mt-3 grid grid-cols-3 gap-3">
                {files.map((file, index) => <Preview key={`${file.name}-${file.lastModified}-${index}`} file={file} onRemove={() => setFiles(files.filter((_, i) => i !== index))} />)}
              </div>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <Link to="/dashboard" className="btn btn-ghost">Cancel</Link>
              <button className="btn btn-primary" disabled={busy}>{busy && <LoaderCircle className="size-4 animate-spin" />}Submit complaint</button>
            </div>
          </form>
        )}
      </Async>
    </div>
  )
}
