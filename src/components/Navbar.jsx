import {
  ArrowRight,
  Bell,
  Download,
  House,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  Search,
  Sun,
  UserRound,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import BrandMark from './BrandMark.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { fetchPendingIncomingCount } from '../services/claimsService.js'
import { useNotifications } from '../hooks/useNotifications.js'
import { useToast } from '../hooks/useToast.js'
import { useTheme } from '../hooks/useTheme.js'

function isInstallPromptDismissed() {
  try {
    return window.localStorage.getItem('foundit-install-dismissed') === 'true'
  } catch (error) {
    console.warn('Unable to read the install prompt preference.', error)
    return false
  }
}

function Navbar({ menuOpen, onMenuChange, onNavigate }) {
  const { user, loading, signOut } = useAuth()
  const location = useLocation()
  const { notifications, markAllRead } = useNotifications()
  const toast = useToast()
  const { preference, resolvedTheme, toggleTheme } = useTheme()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const notificationRef = useRef(null)
  const [signOutError, setSignOutError] = useState('')
  const [pendingClaims, setPendingClaims] = useState({ userId: '', count: 0 })
  const [installPromptEvent, setInstallPromptEvent] = useState(null)
  const displayName = user?.user_metadata?.full_name || user?.email || ''
  const initials = displayName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  const avatarColors = { violet: '#9b7bff', blue: '#60a5fa', teal: '#34d399', rose: '#fb7185', amber: '#fbbf24' }
  const avatarStyle = { '--profile-avatar-color': avatarColors[user?.user_metadata?.avatar_color] || avatarColors.violet }
  const nextTheme = resolvedTheme === 'light' ? 'dark' : 'light'
  const pendingCount = user?.id === pendingClaims.userId ? pendingClaims.count : 0
  const unreadMessageCount = notifications.filter(
    (entry) => !entry.read && entry.title.toLowerCase().startsWith('new message'),
  ).length
  const messageBadgeCount = pendingCount + unreadMessageCount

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

  useEffect(() => {
    function closeOnOutside(event) {
      if (!notificationRef.current?.contains(event.target)) setNotificationsOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    return () => document.removeEventListener('pointerdown', closeOnOutside)
  }, [])

  useEffect(() => {
    if (isInstallPromptDismissed()) return undefined

    function handleBeforeInstallPrompt(event) {
      event.preventDefault()
      setInstallPromptEvent(event)
    }

    function handleAppInstalled() {
      setInstallPromptEvent(null)
      try {
        window.localStorage.removeItem('foundit-install-dismissed')
      } catch (error) {
        console.warn('Unable to clear the install prompt preference.', error)
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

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
    { to: '/browse', label: 'Browse' },
    { to: '/report', label: 'Report' },
    ...(user ? [{ to: '/messages', label: 'Messages', pendingCount: messageBadgeCount }] : []),
    { to: '/dashboard', label: 'Dashboard', pendingCount },
  ]

  async function handleInstallApp() {
    if (!installPromptEvent) return
    try {
      await installPromptEvent.prompt()
      await installPromptEvent.userChoice
      setInstallPromptEvent(null)
    } catch (error) {
      console.error('Unable to install FoundIt as an app.', error)
      toast.error('FoundIt could not be installed right now. Please try again later.')
    }
  }

  function dismissInstallApp() {
    setInstallPromptEvent(null)
    try {
      window.localStorage.setItem('foundit-install-dismissed', 'true')
    } catch (error) {
      console.warn('Unable to save the install prompt preference.', error)
    }
  }

  return (
    <>
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="FoundIt home" onClick={onNavigate}>
          <BrandMark />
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
                {pendingCount > 0 && (
                  <span
                    aria-label={to === '/dashboard'
                      ? `${pendingCount} pending ${pendingCount === 1 ? 'claim' : 'claims'}`
                      : `${pendingCount} unread messages or pending claims`}
                    className="nav-pending-badge"
                    role="status"
                  >
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
          {user && <div className="notification-control" ref={notificationRef}>
            <button className="notification-bell" type="button" aria-label={`Notifications${notifications.some((entry) => !entry.read) ? ', unread' : ''}`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}><Bell size={17} />{notifications.some((entry) => !entry.read) && <span className="notification-dot" />}</button>
            {notificationsOpen && <div className="notification-dropdown"><div className="notification-dropdown-heading"><strong>Notifications</strong><button type="button" onClick={markAllRead}>Mark all read</button></div>{notifications.length ? notifications.map((entry) => <Link key={entry.id} to={entry.to} className={`notification-entry${entry.read ? '' : ' unread'}`} onClick={() => { markAllRead(); setNotificationsOpen(false); onNavigate() }}><strong>{entry.title}</strong><span>{entry.detail}</span></Link>) : <p className="notification-empty">You’re all caught up.</p>}</div>}
          </div>}
          <Link className="button button-small button-primary nav-cta" to="/report" onClick={onNavigate}>
            Post a report <ArrowRight size={15} />
          </Link>
          {installPromptEvent && (
            <div className="nav-install-actions">
              <button className="nav-install-button" onClick={handleInstallApp} type="button">
                <Download aria-hidden="true" size={14} /> Install app
              </button>
              <button
                aria-label="Dismiss install app suggestion"
                className="nav-install-dismiss"
                onClick={dismissInstallApp}
                type="button"
              >
                <X aria-hidden="true" size={14} />
              </button>
            </div>
          )}
          {!loading && (user ? (
            <div className="nav-account">
              <Link className="nav-user" to="/profile" onClick={onNavigate}><span className="avatar nav-user-avatar profile-custom-avatar" style={avatarStyle}>{initials}</span><span>{displayName}</span></Link>
              <button className="nav-signout" onClick={handleSignOut} type="button">Sign out</button>
            </div>
          ) : (
            <Link className="nav-signin" to="/auth" onClick={onNavigate}>Sign in</Link>
          ))}
        </nav>
        <button
          aria-label={`Switch to ${nextTheme} theme`}
          aria-pressed={resolvedTheme === 'light'}
          className="theme-toggle"
          onClick={toggleTheme}
          title={preference === 'system'
            ? `Currently ${resolvedTheme} via system preference. Switch to ${nextTheme} theme.`
            : `Currently using ${resolvedTheme} theme. Switch to ${nextTheme} theme.`}
          type="button"
        >
          {nextTheme === 'light' ? <Sun aria-hidden="true" size={17} /> : <Moon aria-hidden="true" size={17} />}
        </button>
        {signOutError && <p className="nav-auth-error" role="alert">{signOutError}</p>}
      </div>
    </header>
    <nav aria-label="App navigation" className="bottom-app-nav">
      <NavLink end onClick={onNavigate} to="/" className={({ isActive }) => `bottom-nav-link${isActive ? ' active' : ''}`}>
        <House aria-hidden="true" size={19} /><span>Home</span>
      </NavLink>
      <NavLink onClick={onNavigate} to="/browse" className={({ isActive }) => `bottom-nav-link${isActive ? ' active' : ''}`}>
        <Search aria-hidden="true" size={19} /><span>Browse</span>
      </NavLink>
      <NavLink onClick={onNavigate} to="/report" className={({ isActive }) => `bottom-nav-link bottom-nav-report${isActive ? ' active' : ''}`}>
        <span className="bottom-nav-report-icon"><Plus aria-hidden="true" size={22} /></span><span>Report</span>
      </NavLink>
      <NavLink onClick={onNavigate} to="/messages" className={({ isActive }) => `bottom-nav-link${isActive ? ' active' : ''}`}>
        <span className="bottom-nav-icon-wrap"><MessageCircle aria-hidden="true" size={19} />{messageBadgeCount > 0 && <span className="bottom-nav-badge">{messageBadgeCount > 99 ? '99+' : messageBadgeCount}</span>}</span>
        <span>Messages</span>
      </NavLink>
      <NavLink
        onClick={onNavigate}
        to={user ? '/profile' : '/auth'}
        className={({ isActive }) => `bottom-nav-link${isActive || (user && location.pathname === '/dashboard') ? ' active' : ''}`}
      >
        <UserRound aria-hidden="true" size={19} /><span>{user ? 'Account' : 'Sign in'}</span>
      </NavLink>
    </nav>
    </>
  )
}

export default Navbar
