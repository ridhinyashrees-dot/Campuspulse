import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api, tokenStore } from '../lib/api.js'
import { useToast } from './ToastContext.jsx'

const LiveContext = createContext(null)
export const useLive = () => useContext(LiveContext)

const POLL_MS = 20000
const RETRY_MS = 5000

export function LiveProvider({ children }) {
  const toast = useToast()
  // `version` increases whenever server data may have changed; useApi refetches on it.
  const [version, setVersion] = useState(0)
  const [connection, setConnection] = useState('connecting')
  const [inbox, setInbox] = useState({ items: [], unread: 0, loading: true, error: '' })
  const bumpTimer = useRef(null)

  const bump = useCallback(() => {
    clearTimeout(bumpTimer.current)
    bumpTimer.current = setTimeout(() => setVersion((v) => v + 1), 150)
  }, [])

  useEffect(() => {
    const socket = io({
      // A function, so each reconnect attempt sends the current token.
      auth: (send) => send({ token: tokenStore.get() }),
      reconnectionDelayMax: 10000,
      timeout: 8000,
    })
    let retry = null
    let needsResync = false

    const retryLater = () => {
      clearTimeout(retry)
      retry = setTimeout(() => socket.connect(), RETRY_MS)
    }

    socket.on('connect', () => {
      clearTimeout(retry)
      setConnection('live')
      if (needsResync) bump() // fetch anything missed while disconnected
      needsResync = false
    })
    socket.on('disconnect', (reason) => {
      needsResync = true
      setConnection('offline')
      if (reason === 'io server disconnect') retryLater()
    })
    socket.on('connect_error', () => {
      needsResync = true
      setConnection('offline')
      // socket.active is false when the server refused us: retry manually, and let
      // an HTTP call detect an expired session.
      if (!socket.active) {
        api('/auth/me').catch(() => {})
        retryLater()
      }
    })
    socket.on('complaint:changed', bump)
    socket.on('notification:read', bump)
    socket.on('notification:new', (note) => {
      toast.live(note.title, note.message)
      bump()
    })

    return () => {
      clearTimeout(retry)
      clearTimeout(bumpTimer.current)
      socket.removeAllListeners()
      socket.disconnect()
    }
  }, [bump, toast])

  // Fallback: keep data reasonably fresh while live updates are unavailable.
  useEffect(() => {
    if (connection === 'live') return undefined
    const timer = setInterval(bump, POLL_MS)
    return () => clearInterval(timer)
  }, [connection, bump])

  useEffect(() => {
    const controller = new AbortController()
    api('/notifications', { signal: controller.signal })
      .then((data) => setInbox({ ...data, loading: false, error: '' }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setInbox((old) => ({ ...old, loading: false, error: error.message }))
        }
      })
    return () => controller.abort()
  }, [version])

  const markRead = useCallback(async (path) => {
    try {
      await api(path, { method: 'POST' })
      bump()
    } catch (error) {
      toast.error('Could not update notifications', error.message)
    }
  }, [bump, toast])

  const value = useMemo(() => ({
    version, connection, inbox, refresh: bump,
    readOne: (id) => markRead(`/notifications/${id}/read`),
    readAll: () => markRead('/notifications/read-all'),
  }), [version, connection, inbox, bump, markRead])

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}
