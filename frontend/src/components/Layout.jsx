import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const adminLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/employees', label: 'Employees', icon: '♙' },
  { to: '/attendance', label: 'Attendance', icon: '◷' },
  { to: '/leaves', label: 'Leave requests', icon: '▤' },
]
const employeeLinks = [
  { to: '/my-dashboard', label: 'My dashboard', icon: '▦' },
  { to: '/my-attendance', label: 'My attendance', icon: '◷' },
  { to: '/my-leaves', label: 'My leaves', icon: '▤' },
]
const pageTitles = {
  '/dashboard': 'Dashboard', '/employees': 'Employees', '/attendance': 'Attendance', '/leaves': 'Leave requests',
  '/my-dashboard': 'My dashboard', '/my-attendance': 'My attendance', '/my-leaves': 'My leaves',
}

export default function Layout() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const links = user.role === 'admin' ? adminLinks : employeeLinks

  return (
    <div className="app-shell">
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand"><span className="brand-mark">H</span><span>harmony<span className="brand-light">HR</span></span></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map((link) => <NavLink key={link.to} to={link.to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}><span className="nav-icon">{link.icon}</span>{link.label}</NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-icon">?</span><div><strong>Need a hand?</strong><span>Contact your HR team</span></div></div>
          <div className="sidebar-profile"><span className="avatar avatar-small">{user.name?.charAt(0) || user.email.charAt(0)}</span><div className="profile-copy"><strong>{user.name || user.email}</strong><span>{user.role}</span></div></div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="menu-toggle" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>☰</button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{pageTitles[location.pathname] || 'Dashboard'}</strong></div>
          <div className="topbar-actions">
            <button className="icon-button notification-button" aria-label="Notifications">♧<i /></button><span className="topbar-divider" />
            <div className="topbar-user"><span className="avatar">{user.name?.charAt(0) || user.email.charAt(0)}</span><div><strong>{user.name || user.email}</strong><span>{user.role === 'admin' ? 'Administrator' : 'Employee'}</span></div></div>
            <button className="logout-button" onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="footer">© 2026 Harmony HR <span>People first, always.</span></footer>
      </div>
    </div>
  )
}
