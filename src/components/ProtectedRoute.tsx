import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getAccessToken } from '../session/adminSession'

export function ProtectedRoute() {
  const { user } = useAuth()
  const location = useLocation()

  if (!user || !getAccessToken()) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
