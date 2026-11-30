import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-slate-600">The page hit an unexpected error.</p>
          <button type="button" className="btn btn-primary mt-4" onClick={() => window.location.assign('/')}>Reload CampusPulse</button>
        </div>
      </div>
    )
  }
}
