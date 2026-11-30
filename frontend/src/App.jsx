import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { Spinner } from './components/ui.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { LiveProvider } from './context/LiveContext.jsx'
import { homeFor } from './lib/format.js'
import AdminDashboard from './pages/AdminDashboard.jsx'
import AdminRegister from './pages/AdminRegister.jsx'
import Analytics from './pages/Analytics.jsx'
import ComplaintDetail from './pages/ComplaintDetail.jsx'
import Complaints from './pages/Complaints.jsx'
import Login from './pages/Login.jsx'
import NewComplaint from './pages/NewComplaint.jsx'
import NotFound from './pages/NotFound.jsx'
import Notifications from './pages/Notifications.jsx'
import Register from './pages/Register.jsx'
import Staff from './pages/Staff.jsx'
import StudentDashboard from './pages/StudentDashboard.jsx'

function RequireRole({ role }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />
  return (
    // The key gives each signed-in user a fresh socket and fresh notification state.
    <LiveProvider key={user.id}>
      <Layout />
    </LiveProvider>
  )
}

function GuestOnly({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return children
  // Single place that redirects after sign-in: back to the requested page if the role allows.
  const from = location.state?.from
  const allowed = from && from !== '/' && from.startsWith('/admin') === (user.role === 'admin')
  return <Navigate to={allowed ? from : homeFor(user)} replace />
}

export default function App() {
  const { user, ready } = useAuth()
  if (!ready) return <Spinner label="Starting CampusPulse…" className="min-h-screen" />

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? homeFor(user) : '/login'} replace />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
<Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
<Route path="/admin-register" element={<GuestOnly><AdminRegister /></GuestOnly>} />

      <Route element={<RequireRole role="student" />}>
        <Route path="/dashboard" element={<StudentDashboard />} />
        <Route path="/complaints" element={<Complaints />} />
        <Route path="/complaints/new" element={<NewComplaint />} />
        <Route path="/complaints/:id" element={<ComplaintDetail />} />
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      <Route element={<RequireRole role="admin" />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/complaints" element={<Complaints />} />
        <Route path="/admin/complaints/:id" element={<ComplaintDetail />} />
        <Route path="/admin/analytics" element={<Analytics />} />
        <Route path="/admin/staff" element={<Staff />} />
        <Route path="/admin/notifications" element={<Notifications />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
