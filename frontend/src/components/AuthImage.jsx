import { useEffect, useState } from 'react'
import { apiBlob } from '../lib/api.js'

/** Images are private, so fetch them with the auth header and show an object URL. */
export default function AuthImage({ image }) {
  const [source, setSource] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let url = ''
    apiBlob(`/images/${image.id}`, { signal: controller.signal })
      .then((blob) => {
        url = URL.createObjectURL(blob)
        setSource(url)
      })
      .catch((error) => { if (error.name !== 'AbortError') setFailed(true) })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [image.id])

  if (failed) return <div className="grid h-40 place-items-center rounded-xl bg-slate-100 text-sm text-slate-500">Image unavailable</div>
  if (!source) return <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
  return (
    <a href={source} target="_blank" rel="noreferrer" title="Open full image">
      <img src={source} alt={`Issue photo: ${image.original_name}`} className="h-40 w-full rounded-xl border border-slate-200 object-cover" />
    </a>
  )
}
