import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <p className="text-6xl font-bold text-indigo-600">404</p>
        <h1 className="mt-2 text-xl font-bold">Page not found</h1>
        <p className="mt-1 text-slate-500">That page does not exist or has moved.</p>
        <Link to="/" className="btn btn-primary mt-5">Go to home</Link>
      </div>
    </div>
  )
}
