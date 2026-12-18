import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { MetricsPage } from './pages/MetricsPage'
import { PlanningsPage } from './pages/PlanningsPage'
import { TechniquesPage } from './pages/TechniquesPage'
import { TrainingPage } from './pages/TrainingPage'

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<PlanningsPage />} />
          <Route path="metricas" element={<MetricsPage />} />
          <Route path="treinos" element={<TrainingPage />} />
          <Route path="tecnicas" element={<TechniquesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
