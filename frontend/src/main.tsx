import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { App } from './App'
import { AuthProvider } from './context/AuthContext'
import { installLocalBackend } from './local/server'
import { applyTheme } from './theme'
import './styles.css'

installLocalBackend()
applyTheme()

function syncDisplayMode() {
  const iosStandalone =
    'standalone' in navigator &&
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || iosStandalone
  document.documentElement.classList.toggle('is-standalone', standalone)
}

syncDisplayMode()
window.matchMedia('(display-mode: standalone)').addEventListener('change', syncDisplayMode)

if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Sem o service worker o site continua usável; a instalação pode falhar neste carregamento.
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
