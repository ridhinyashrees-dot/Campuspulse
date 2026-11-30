import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ErrorState } from '../components/ui.jsx'
import { api, tokenStore } from '../lib/api.js'
import { useToast } from './ToastContext.jsx'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const toast = useToast()
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [startError, setStartError] = useState('')

  const restore = useCallback(async () => {
    setStartError('')
    setReady(false)
    if (tokenStore.get()) {
      try {
        setUser((await api('/auth/me')).user)
      } catch (error) {
        if (error.status !== 401) {
          setStartError(error.message) // keep the token; the server may just be down
          return
        }
        tokenStore.clear()
      }
    }
    setReady(true)
  }, [])

  useEffect(() => { restore() }, [restore])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  useEffect(() => {
    const expire = () => {
      logout()
      toast.info('Session ended', 'Please sign in again.')
    }
    window.addEventListener('campuspulse:unauthorized', expire)
    return () => window.removeEventListener('campuspulse:unauthorized', expire)
  }, [logout, toast])

  const authenticate = useCallback(async (path, body) => {
    const data = await api(path, { method: 'POST', body })
    tokenStore.set(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const value = useMemo(() => ({
    user, ready, logout,
    login: (body) => authenticate('/auth/login', body),
    register: (body) => authenticate('/auth/register', body),
    adminRegister: (body) => authenticate('/auth/admin-register', body),
  }), [user, ready, logout, authenticate])

  if (startError) {
    return <div className="grid min-h-screen place-items-center p-6"><ErrorState message={startError} onRetry={restore} /></div>
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
