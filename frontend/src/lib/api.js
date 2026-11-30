const TOKEN_KEY = 'campuspulse.token'

// sessionStorage is per tab, so a student and an admin can be signed in side by side.
export const tokenStore = {
  get() {
    try { return sessionStorage.getItem(TOKEN_KEY) } catch { return null }
  },
  set(token) {
    try { sessionStorage.setItem(TOKEN_KEY, token) } catch { /* storage unavailable */ }
  },
  clear() {
    try { sessionStorage.removeItem(TOKEN_KEY) } catch { /* storage unavailable */ }
  },
}

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

async function send(path, { method = 'GET', body, signal } = {}) {
  const token = tokenStore.get()
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  const isForm = body instanceof FormData
  if (body && !isForm) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`/api${path}`, {
      method, headers, signal,
      body: body && !isForm ? JSON.stringify(body) : body,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Cannot reach the server. Check that the backend is running.')
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    // Only sign out if the rejected token is still the current one.
    if (response.status === 401 && token && token === tokenStore.get()) {
      window.dispatchEvent(new Event('campuspulse:unauthorized'))
    }
    const fallback = response.status >= 500
      ? 'The server is unavailable. Check that the backend is running.'
      : `Request failed (${response.status}).`
    throw new ApiError(data?.error || fallback, response.status, data?.fields)
  }
  return response
}

export async function api(path, options) {
  const response = await send(path, options)
  return response.json()
}

export async function apiBlob(path, options) {
  const response = await send(path, options)
  return response.blob()
}
