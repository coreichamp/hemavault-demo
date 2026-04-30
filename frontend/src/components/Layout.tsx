import { ReactNode, useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './Layout.css'

interface Props {
  children: ReactNode
  title?: string
  backTo?: string
  actions?: ReactNode
}

type NavItem = { to: string; label: string; icon: ReactNode; exact?: boolean }

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Measurements',
    exact: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
  },
]

const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    to: '/admin/patients',
    label: 'Patients',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        <path d="M12 11h4" />
        <path d="M12 16h4" />
        <path d="M8 11h.01" />
        <path d="M8 16h.01" />
      </svg>
    ),
  },
  {
    to: '/admin/users',
    label: 'Users',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    to: '/admin/devices',
    label: 'Devices',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <rect x="9" y="9" width="6" height="6" />
        <line x1="9" y1="1" x2="9" y2="4" />
        <line x1="15" y1="1" x2="15" y2="4" />
        <line x1="9" y1="20" x2="9" y2="23" />
        <line x1="15" y1="20" x2="15" y2="23" />
        <line x1="20" y1="9" x2="23" y2="9" />
        <line x1="20" y1="14" x2="23" y2="14" />
        <line x1="1" y1="9" x2="4" y2="9" />
        <line x1="1" y1="14" x2="4" y2="14" />
      </svg>
    ),
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
]

function NavLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  return (
    <Link
      to={item.to}
      onClick={onClick}
      style={{
        ...styles.navItem,
        ...(active ? styles.navItemActive : {}),
      }}
    >
      {active && <span style={styles.activeBar} />}
      <span style={styles.navIcon}>{item.icon}</span>
      <span>{item.label}</span>
    </Link>
  )
}

export default function Layout({ children, title, backTo, actions }: Props) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Close mobile menu when navigating
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  function isActive(to: string, exact?: boolean) {
    return exact ? location.pathname === to : location.pathname.startsWith(to)
  }

  const initial = user?.name?.[0]?.toUpperCase() ?? '?'

  return (
    <div className="hv-page">
      <aside className={`hv-sidebar${mobileOpen ? ' open' : ''}`}>
        <div style={styles.brand}>
          <Link to="/" style={styles.logo}>
            <svg width="20" height="20" viewBox="0 0 32 32" style={styles.logoIcon}>
              <path d="M16 2 C16 2, 5 16, 5 22 A11 11 0 0 0 27 22 C27 16, 16 2, 16 2 Z" fill="#c0392b"/>
              <circle cx="16" cy="19" r="3" fill="#ffffff"/>
              <rect x="14.5" y="19" width="3" height="5.5" fill="#ffffff"/>
            </svg>
            HemaVault
          </Link>
          <span style={styles.demoBadge}>DEMO</span>
        </div>

        <nav style={styles.nav}>
          {NAV_ITEMS.map(item => (
            <NavLink key={item.to} item={item} active={isActive(item.to, item.exact)} />
          ))}

          {user?.role === 'admin' && (
            <>
              <div style={styles.navSection}>Admin</div>
              {ADMIN_NAV_ITEMS.map(item => (
                <NavLink key={item.to} item={item} active={isActive(item.to, item.exact)} />
              ))}
            </>
          )}
        </nav>

        <div style={styles.userWrap}>
          <div style={styles.avatar}>{initial}</div>
          <div style={styles.userInfo}>
            <span style={styles.userName}>{user?.name}</span>
            <span style={styles.userEmail}>{user?.email}</span>
          </div>
          <button onClick={logout} style={styles.logoutBtn} title="Logout" aria-label="Logout">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>

      <div className={`hv-backdrop${mobileOpen ? ' open' : ''}`} onClick={() => setMobileOpen(false)} />

      <div className="hv-content-wrap">
        <header className="hv-page-header">
          <div style={styles.pageHeaderLeft}>
            <button
              className="hv-menu-toggle"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            {backTo && (
              <button onClick={() => navigate(backTo)} style={styles.backBtn} aria-label="Back">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
              </button>
            )}
            {title && <h1 className="hv-page-title" style={styles.pageTitle}>{title}</h1>}
          </div>
          {actions && <div className="hv-page-header-actions" style={styles.pageHeaderActions}>{actions}</div>}
        </header>
        <main className="hv-main">{children}</main>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  brand: {
    padding: '1.25rem 1.25rem 1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.55rem',
  },
  logo: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '1.2rem',
    fontWeight: 700,
    color: '#c0392b',
    textDecoration: 'none',
    letterSpacing: '-0.015em',
  },
  logoIcon: { flexShrink: 0 },
  demoBadge: {
    fontSize: '0.58rem',
    fontWeight: 700,
    background: '#fef3c7',
    color: '#92400e',
    border: '1px solid #fcd34d',
    borderRadius: '4px',
    padding: '2px 6px',
    letterSpacing: '0.05em',
  },
  nav: {
    flex: 1,
    padding: '0.5rem 0.6rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    overflowY: 'auto',
  },
  navItem: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '0.7rem',
    padding: '0.55rem 0.85rem',
    borderRadius: '8px',
    color: '#4b5563',
    textDecoration: 'none',
    fontSize: '0.875rem',
    fontWeight: 500,
    transition: 'background 0.15s, color 0.15s',
  },
  navItemActive: { background: '#fef2f2', color: '#c0392b', fontWeight: 600 },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: '20%',
    bottom: '20%',
    width: '3px',
    background: '#c0392b',
    borderRadius: '0 2px 2px 0',
  },
  navIcon: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '20px' },
  navSection: {
    fontSize: '0.68rem',
    fontWeight: 700,
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    padding: '1rem 0.85rem 0.35rem',
  },
  userWrap: {
    padding: '0.75rem',
    borderTop: '1px solid #e5e7eb',
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: '#fef2f2',
    color: '#c0392b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: '0.85rem',
    flexShrink: 0,
  },
  userInfo: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 },
  userName: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: '#111827',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  userEmail: {
    fontSize: '0.72rem',
    color: '#6b7280',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  logoutBtn: {
    background: 'none',
    border: 'none',
    padding: '0.4rem',
    cursor: 'pointer',
    color: '#9ca3af',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '6px',
    flexShrink: 0,
  },
  pageHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flex: 1,
    minWidth: 0,
  },
  pageHeaderActions: { display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 },
  backBtn: {
    background: 'none',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '0.4rem 0.55rem',
    cursor: 'pointer',
    color: '#4b5563',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    margin: 0,
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#111827',
    letterSpacing: '-0.01em',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
}
