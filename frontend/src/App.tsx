import { useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { hasSeenSplash, SplashIntro } from './components/SplashIntro'
import { useAuth } from './context/AuthContext'
import { LoginScreen } from './pages/LoginScreen'
import { MetricsPage } from './pages/MetricsPage'
import { PlanningsPage } from './pages/PlanningsPage'
import { TrainingPage } from './pages/TrainingPage'

export function App() {
  const [showSplash, setShowSplash] = useState(() => !hasSeenSplash())
  const auth = useAuth()

  if (showSplash) {
    return <SplashIntro onDone={() => setShowSplash(false)} />
  }

  if (auth.status === 'loading') {
    return <div className="login-screen" aria-busy="true" />
  }

  if (auth.status === 'signed-out') {
    return <LoginScreen />
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<PlanningsPage />} />
          <Route path="metricas" element={<MetricsPage />} />
          <Route path="treinos" element={<TrainingPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
