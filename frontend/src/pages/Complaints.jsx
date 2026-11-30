import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, CirclePlus, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import ComplaintList from '../components/ComplaintList.jsx'
import { Async, EmptyState, PageHeader, Select } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import useApi from '../hooks/useApi.js'
import useMeta from '../hooks/useMeta.js'

const FILTERS = [
  { key: 'status', label: 'All statuses', list: 'statuses' },
  { key: 'category', label: 'All categories', list: 'categories' },
  { key: 'location', label: 'All locations', list: 'locations' },
  { key: 'priority', label: 'All priorities', list: 'priorities' },
]
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'priority', label: 'Highest priority' },
]

export default function Complaints() {
  const { user } = useAuth()
  const isAdmin = user.role === 'admin'
  // Filters live in the URL, so they survive Back/refresh and can be linked to.
  const [params, setParams] = useSearchParams()
  const meta = useMeta()
  const urlQuery = params.get('q') || ''
  const [search, setSearch] = useState(urlQuery)
  const page = Number(params.get('page') || 1)

  const query = new URLSearchParams(params)
  query.set('per_page', '10')
  const result = useApi(`/complaints?${query}`)

  function change(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  // Follow outside URL changes (sidebar links, Back), then debounce typing.
  const lastSent = useRef(urlQuery)
  useEffect(() => {
    if (urlQuery !== lastSent.current) {
      lastSent.current = urlQuery
      setSearch(urlQuery)
    }
  }, [urlQuery])
  useEffect(() => {
    const value = search.trim()
    if (value === lastSent.current) return undefined
    const timer = setTimeout(() => {
      lastSent.current = value
      change('q', value)
    }, 350)
    return () => clearTimeout(timer)
  }, [search, params])

  // If the current page empties (for example after a live update), step back.
  const pages = result.data?.pages
  useEffect(() => {
    if (pages && !result.stale && page > pages) change('page', String(pages))
  }, [pages, page, result.stale])

  const filtered = ['q', ...FILTERS.map((f) => f.key)].some((key) => params.get(key))
  const clear = () => {
    lastSent.current = ''
    setSearch('')
    setParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader title={isAdmin ? 'All complaints' : 'My complaints'} subtitle={isAdmin ? 'Search, filter and prioritise campus issues.' : 'Your complete complaint history.'}>
        {!isAdmin && <Link to="/complaints/new" className="btn btn-primary"><CirclePlus className="size-4" />Report an issue</Link>}
      </PageHeader>
      <div className="card p-4">
        <label className="relative block">
          <span className="sr-only">Search complaints</span>
          <Search className="absolute top-3 left-3.5 size-4 text-slate-400" />
          <input className="input pl-10" type="search" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isAdmin ? 'Search title, description, location, ID or student…' : 'Search title, description, location or ID…'} />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {FILTERS.map(({ key, label, list }) => (
            <Select key={key} aria-label={label} placeholder={label} options={meta?.[list] || []} value={meta ? params.get(key) || '' : ''} onChange={(e) => change(key, e.target.value)} />
          ))}
          <Select aria-label="Sort by" options={SORTS} value={params.get('sort') || 'newest'} onChange={(e) => change('sort', e.target.value)} />
        </div>
      </div>

      <div className={`mt-5 transition ${result.stale ? 'opacity-60' : ''}`}>
        <Async query={result}>
          {(data) => (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-sm text-slate-500">
                <span>{data.total} {data.total === 1 ? 'complaint' : 'complaints'}</span>
                {filtered && <button type="button" onClick={clear} className="font-semibold text-indigo-600">Clear filters</button>}
              </div>
              {data.items.length ? <ComplaintList items={data.items} /> : (
                <EmptyState title={filtered ? 'No matching complaints' : 'No complaints yet'} message={filtered ? 'Try a different search or clear the filters.' : 'Reports will appear here.'} />
              )}
              {data.pages > 1 && (
                <nav aria-label="Pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                  <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => change('page', String(page - 1))}><ChevronLeft className="size-4" />Previous</button>
                  <span className="text-sm text-slate-500">Page {data.page} of {data.pages}</span>
                  <button type="button" className="btn btn-ghost" disabled={page >= data.pages} onClick={() => change('page', String(page + 1))}>Next<ChevronRight className="size-4" /></button>
                </nav>
              )}
            </section>
          )}
        </Async>
      </div>
    </>
  )
}
