import { useCallback, useEffect, useState } from 'react'
import { useLive } from '../context/LiveContext.jsx'
import { api } from '../lib/api.js'

const resource = (path) => path.split('?')[0]

/** GET `path`, refetching quietly on live updates (old data stays on screen). */
export default function useApi(path) {
  const { version } = useLive()
  const [state, setState] = useState({ path: '', data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api(path, { signal: controller.signal })
      .then((data) => setState({ path, data, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState((old) => ({
          path,
          data: resource(old.path) === resource(path) ? old.data : null,
          error,
        }))
      })
    return () => controller.abort()
  }, [path, version, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const sameResource = resource(state.path) === resource(path)
  return {
    data: sameResource ? state.data : null,
    error: state.path === path ? state.error : null,
    loading: !sameResource || (state.path !== path && !state.data),
    stale: sameResource && state.path !== path,
    reload,
  }
}
