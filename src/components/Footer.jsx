import { ArrowUpRight, Heart, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand-block">
            <Link className="brand" to="/">
              <span className="brand-mark" aria-hidden="true">f<span /></span>
              <span>found<span className="brand-it">it</span></span>
            </Link>
            <p>A little more hope, whenever something goes missing.</p>
          </div>
          <div className="footer-links">
            <Link to="/browse">Browse items <ArrowUpRight size={14} /></Link>
            <Link to="/report">Report an item <ArrowUpRight size={14} /></Link>
            <Link to="/dashboard">My dashboard <ArrowUpRight size={14} /></Link>
          </div>
          <div className="footer-location"><MapPin size={15} /> Made with care in Kathmandu</div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 FoundIt. Bringing people & their things back together.</span>
          <span>Made with <Heart size={13} fill="currentColor" /> for our communities</span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
