import { useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { hasSeenSplash, SplashScreen } from './components/SplashScreen'
import { MetricsPage } from './pages/MetricsPage'
import { PlanningsPage } from './pages/PlanningsPage'
import { TrainingPage } from './pages/TrainingPage'

export function App() {
  const [showSplash, setShowSplash] = useState(() => !hasSeenSplash())

  return (
    <>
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
      {showSplash ? <SplashScreen onDone={() => setShowSplash(false)} /> : null}
    </>
  )
}
