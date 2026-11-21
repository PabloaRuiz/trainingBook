import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { useAuth, AuthProvider } from './context/AuthContext'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { MetricsPage } from './pages/MetricsPage'
import { RegisterPage } from './pages/RegisterPage'
import { PlanningsPage } from './pages/PlanningsPage'
import { TechniquesPage } from './pages/TechniquesPage'
import { TrainingPage } from './pages/TrainingPage'

function RequireAuth() {
  const { state } = useAuth()

  if (state.status === 'loading') {
    return <div className="empty-state">Carregando sessão...</div>
  }

  if (state.status !== 'authenticated') {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

function PublicOnly() {
  const { state } = useAuth()

  if (state.status === 'loading') {
    return <div className="empty-state">Carregando sessão...</div>
  }

  if (state.status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route element={<PublicOnly />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/cadastro" element={<RegisterPage />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route index element={<PlanningsPage />} />
              <Route path="metricas" element={<MetricsPage />} />
              <Route path="treinos" element={<TrainingPage />} />
              <Route path="tecnicas" element={<TechniquesPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  )
}
