import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import DynamicBackground from './DynamicBackground.jsx'
import ClickRippleEffect from './ClickRippleEffect.jsx'
import '../App.css'

function AppShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className={`app-shell${scrolled ? ' is-scrolled' : ''}`}>
      <DynamicBackground />
      <ClickRippleEffect />
      <Navbar
        menuOpen={menuOpen}
        onMenuChange={setMenuOpen}
        onNavigate={() => setMenuOpen(false)}
      />
      <main key={location.pathname} className="page-transition">
        {children ?? <Outlet />}
      </main>
      <Footer />
    </div>
  )
}

export default AppShell
