import { ArrowRight, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

function Navbar({ menuOpen, onMenuChange, onNavigate }) {
  const { user, loading, signOut } = useAuth()
  const [signOutError, setSignOutError] = useState('')
  const displayName = user?.user_metadata?.full_name || user?.email || ''
  const initials = displayName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
      onNavigate()
    } catch (error) {
      setSignOutError(error.message || 'Unable to sign out. Please try again.')
    }
  }

  const navLinks = [
    { to: '/browse', label: 'Browse items' },
    { to: '/report', label: 'Report an item' },
    { to: '/dashboard', label: 'My dashboard' },
  ]

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="FoundIt home" onClick={onNavigate}>
          <span className="brand-mark" aria-hidden="true">
            f
            <span />
          </span>
          <span>found<span className="brand-it">it</span></span>
        </Link>
        <button
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          className="menu-toggle"
          onClick={() => onMenuChange(!menuOpen)}
          type="button"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`primary-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          <div className="nav-links">
            {navLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onNavigate}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {label}
              </NavLink>
            ))}
          </div>
          <Link className="button button-small button-primary nav-cta" to="/report" onClick={onNavigate}>
            Post a report <ArrowRight size={15} />
          </Link>
          {!loading && (user ? (
            <div className="nav-account">
              <span className="nav-user"><span className="avatar nav-user-avatar">{initials}</span><span>{displayName}</span></span>
              <button className="nav-signout" onClick={handleSignOut} type="button">Sign out</button>
            </div>
          ) : (
            <Link className="nav-signin" to="/auth" onClick={onNavigate}>Sign in</Link>
          ))}
        </nav>
        {signOutError && <p className="nav-auth-error" role="alert">{signOutError}</p>}
      </div>
    </header>
  )
}

export default Navbar
