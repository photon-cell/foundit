import { ArrowRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { fetchPendingIncomingCount } from '../services/claimsService.js'

function Navbar({ menuOpen, onMenuChange, onNavigate }) {
  const { user, loading, signOut } = useAuth()
  const location = useLocation()
  const [signOutError, setSignOutError] = useState('')
  const [pendingClaims, setPendingClaims] = useState({ userId: '', count: 0 })
  const displayName = user?.user_metadata?.full_name || user?.email || ''
  const initials = displayName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  useEffect(() => {
    if (!user?.id) return undefined
    let active = true
    fetchPendingIncomingCount(user.id)
      .then((count) => {
        if (active) setPendingClaims({ userId: user.id, count })
      })
      .catch((error) => {
        console.error('Unable to load pending claim count.', error)
        if (active) setPendingClaims({ userId: user.id, count: 0 })
      })
    return () => { active = false }
  }, [user?.id, location.pathname, location.search])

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
    { to: '/dashboard', label: 'My dashboard', pendingCount: user?.id === pendingClaims.userId ? pendingClaims.count : 0 },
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
            {navLinks.map(({ to, label, pendingCount }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onNavigate}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {label}
                {to === '/dashboard' && user && pendingCount > 0 && (
                  <span aria-label={`${pendingCount} pending ${pendingCount === 1 ? 'claim' : 'claims'}`} className="nav-pending-badge" role="status">{pendingCount}</span>
                )}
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
