import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { MainLayout } from './layouts/MainLayout'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { KycDetailPage } from './pages/KycDetailPage'
import { KycManagementPage } from './pages/KycManagementPage'
import { LoginPage } from './pages/LoginPage'
import { UserDetailPage } from './pages/UserDetailPage'
import { UsersManagementPage } from './pages/UsersManagementPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/users/:userId" element={<UserDetailPage />} />
            <Route path="/users" element={<UsersManagementPage />} />
            <Route path="/kyc/:userId" element={<KycDetailPage />} />
            <Route path="/kyc" element={<KycManagementPage />} />
            <Route path="/dashboard" element={<ComingSoonPage />} />
            <Route path="/transactions" element={<ComingSoonPage />} />
            <Route path="/merchants" element={<ComingSoonPage />} />
            <Route path="/audit" element={<ComingSoonPage />} />
            <Route path="/help" element={<ComingSoonPage />} />
            <Route path="/settings" element={<ComingSoonPage />} />
          </Route>
        </Route>
        <Route path="/" element={<Navigate to="/users" replace />} />
        <Route path="*" element={<Navigate to="/users" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
