import { Routes, Route } from 'react-router-dom'
import { Outlet } from 'react-router-dom'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { Sidebar } from '@/components/layout/Sidebar'
import { NotificationToasts } from '@/components/layout/NotificationToasts'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { RequestsPage } from '@/pages/RequestsPage'
import { RequestDetailPage } from '@/pages/RequestDetailPage'
import { NewRequestPage } from '@/pages/NewRequestPage'
import { SLAPage } from '@/pages/SLAPage'
import { SLAFormPage } from '@/pages/SLAFormPage'
import { AuditPage } from '@/pages/AuditPage'

function DashboardLayout() {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 p-6 overflow-y-auto">
        <Outlet />
      </main>
      <NotificationToasts />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/"             element={<DashboardPage />} />
          <Route path="/requests"     element={<RequestsPage />} />
          <Route path="/requests/new" element={<NewRequestPage />} />
          <Route path="/requests/:id" element={<RequestDetailPage />} />
          <Route path="/sla"          element={<SLAPage />} />
          <Route path="/sla/new"      element={<SLAFormPage />} />
          <Route path="/sla/:id"      element={<SLAFormPage />} />
          <Route path="/audit"        element={<AuditPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
