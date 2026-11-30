export const homeFor = (user) => (user.role === 'admin' ? '/admin' : '/dashboard')

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export function timeAgo(iso) {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

export function formatHours(hours) {
  if (hours === null || hours === undefined) return '—'
  return hours < 48 ? `${hours} h` : `${(hours / 24).toFixed(1)} days`
}

// Status colours are reserved for status; every use also shows the text label.
export const STATUS_COLORS = {
  Pending: '#f2a600',
  'In Progress': '#257de0',
  Resolved: '#008a17',
  Rejected: '#ec4647',
}
export const SERIES = { reported: '#257de0', resolved: '#f47230', single: '#257de0' }
