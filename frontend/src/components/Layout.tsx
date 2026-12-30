import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Capacitor } from '@capacitor/core'
import { applyTheme, readTheme, saveTheme, type ThemeName } from '../theme'
import { AccountSheet } from './AccountSheet'

const links = [
  { to: '/', label: 'Planos', icon: DashboardIcon },
  { to: '/treinos', label: 'Treinos', icon: DumbbellIcon },
  { to: '/metricas', label: 'Métricas', icon: ChartIcon },
]

const titles: Record<string, string> = {
  '/': 'Planos',
  '/treinos': 'Treinos',
  '/metricas': 'Métricas',
}

type LayoutContextValue = {
  setAppBarActions: (actions: ReactNode) => void
}

const LayoutContext = createContext<LayoutContextValue | null>(null)

export function useAppBarActions(actions: ReactNode) {
  const context = useContext(LayoutContext)
  useEffect(() => {
    if (!context) return
    context.setAppBarActions(actions)
    return () => context.setAppBarActions(null)
  }, [actions, context])
}

type InstallPrompt = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" fill="currentColor" />
      <rect x="13" y="3.5" width="7.5" height="5" rx="2" fill="currentColor" />
      <rect x="13" y="10.5" width="7.5" height="10" rx="2" fill="currentColor" />
      <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" fill="currentColor" />
    </svg>
  )
}

function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 19h16" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M7 16V10" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
      <path d="M12 16V6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
      <path d="M17 16v-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
    </svg>
  )
}

function DumbbellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 9.5v5M7 7.5v9M17 7.5v9M21 9.5v5M7 12h10"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.1"
      />
    </svg>
  )
}

function InstallHint() {
  const [chromiumPrompt, setChromiumPrompt] = useState<InstallPrompt | null>(null)
  const [iosHint, setIosHint] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone) return

    const onPrompt = (event: Event) => {
      event.preventDefault()
      if (sessionStorage.getItem('trainingbook.installDismissed') === '1') return
      setChromiumPrompt(event as InstallPrompt)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)

    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    if (ios && localStorage.getItem('trainingbook.iosInstallDismissed') !== '1') {
      setIosHint(true)
    }

    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  if (chromiumPrompt) {
    return (
      <div className="install-hint" role="region" aria-label="Instalar aplicativo">
        <p>Instale o TrainingBook na tela inicial para abrir sem a barra do navegador.</p>
        <div className="install-hint-actions">
          <button
            className="button primary"
            type="button"
            onClick={() => {
              void chromiumPrompt.prompt()
              setChromiumPrompt(null)
            }}
          >
            Instalar
          </button>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              sessionStorage.setItem('trainingbook.installDismissed', '1')
              setChromiumPrompt(null)
            }}
          >
            Agora não
          </button>
        </div>
      </div>
    )
  }

  if (!iosHint) return null

  return (
    <div className="install-hint" role="region" aria-label="Instalar aplicativo">
      <p>No iPhone, toque em Compartilhar e escolha Adicionar à Tela de Início.</p>
      <div className="install-hint-actions">
        <button
          className="button secondary"
          type="button"
          onClick={() => {
            localStorage.setItem('trainingbook.iosInstallDismissed', '1')
            setIosHint(false)
          }}
        >
          Entendi
        </button>
      </div>
    </div>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M15.5 4.5A7.5 7.5 0 1 0 19.5 15 6 6 0 0 1 15.5 4.5Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

export function Layout() {
  const location = useLocation()
  const [appBarActions, setAppBarActions] = useState<ReactNode>(null)
  const [theme, setTheme] = useState<ThemeName>(() => readTheme())
  const [accountOpen, setAccountOpen] = useState(false)
  const showInstallHint = !Capacitor.isNativePlatform() && !location.pathname.startsWith('/treinos')
  const title = titles[location.pathname] || 'TrainingBook'
  const context = useMemo(() => ({ setAppBarActions }), [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'gray' : 'dark'
    saveTheme(next)
    setTheme(next)
  }

  return (
    <LayoutContext.Provider value={context}>
      <div className="app-shell">
        <header className="app-bar">
          <h1 className="app-bar-title">{title}</h1>
          <div className="app-bar-actions">
            <button
              className="icon-action"
              type="button"
              aria-label={theme === 'dark' ? 'Usar tema cinza' : 'Usar tema escuro'}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            {appBarActions}
            <button className="icon-action" type="button" aria-label="Conta" onClick={() => setAccountOpen(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" />
                <path
                  d="M5.5 19c.8-3.2 3.2-5 6.5-5s5.7 1.8 6.5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
              </svg>
            </button>
          </div>
        </header>

        <main className="content">
          {showInstallHint && <InstallHint />}
          <Outlet />
        </main>

        <nav className="tab-bar" aria-label="Navegação principal">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => (isActive ? 'tab-link active' : 'tab-link')}
            >
              <span className="tab-icon" aria-hidden="true">
                <link.icon />
              </span>
              {link.label}
            </NavLink>
          ))}
        </nav>
        {accountOpen ? <AccountSheet onClose={() => setAccountOpen(false)} /> : null}
      </div>
    </LayoutContext.Provider>
  )
}
