import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import '../App.css'

function AppShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  return (
    <>
      <Navbar
        menuOpen={menuOpen}
        onMenuChange={setMenuOpen}
        onNavigate={() => setMenuOpen(false)}
      />
      <main key={location.pathname} className="page-transition">
        {children ?? <Outlet />}
      </main>
      <Footer />
    </>
  )
}

export default AppShell
