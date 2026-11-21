import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../context/AuthContext'
import logo from '../../img/trainingbook-logo.svg'

const links = [
  { to: '/', label: 'Planejamentos', icon: DashboardIcon },
  { to: '/metricas', label: 'Métricas', icon: ChartIcon },
  { to: '/treinos', label: 'Treinos', icon: DumbbellIcon },
  { to: '/tecnicas', label: 'Técnicas', icon: BookIcon },
]

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" />
      <rect x="13" y="3" width="8" height="5" rx="2" fill="currentColor" />
      <rect x="13" y="10" width="8" height="11" rx="2" fill="currentColor" />
      <rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" />
    </svg>
  )
}

function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 19h16"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path
        d="M7 16V9"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path
        d="M12 16V5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path
        d="M17 16v-4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function DumbbellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 9v6M7 7v10M17 7v10M21 9v6M7 12h10"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6 4h11a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M8 8h7M8 12h7" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M10 17l5-5-5-5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M15 12H4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path
        d="M20 4v16"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}

export function Layout() {
  const { state, logout } = useAuth()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-main">
          <NavLink className="sidebar-brand" to="/" aria-label="TrainingBook, início">
            <img src={logo} alt="TrainingBook" />
          </NavLink>
          {state.status === 'authenticated' && (
            <div className="sidebar-user">
              <div>
                <strong>{state.user.name}</strong>
                <span>{state.user.email}</span>
              </div>
            </div>
          )}
          <nav aria-label="Navegação principal">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <span className="nav-icon" aria-hidden="true">
                  <link.icon />
                </span>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
        {state.status === 'authenticated' && (
          <div className="sidebar-footer">
            <button className="button secondary sidebar-logout" type="button" onClick={logout}>
              Sair
            </button>
          </div>
        )}
      </aside>
      <main className="content">
        <NavLink className="mobile-brand" to="/" aria-label="TrainingBook, início">
          <img src={logo} alt="TrainingBook" />
        </NavLink>
        <Outlet />
      </main>
      <nav className="mobile-nav" aria-label="Navegação principal">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            <span className="nav-icon" aria-hidden="true">
              <link.icon />
            </span>
            {link.label}
          </NavLink>
        ))}
        {state.status === 'authenticated' && (
          <button className="mobile-logout nav-link" type="button" onClick={logout}>
            <span className="nav-icon" aria-hidden="true">
              <LogoutIcon />
            </span>
            Sair
          </button>
        )}
      </nav>
    </div>
  )
}
