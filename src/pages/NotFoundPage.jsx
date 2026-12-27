import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <section className="container not-found-page">
      <title>Page not found — FoundIt</title>
      <span className="empty-state-icon"><Search size={23} /></span>
      <span className="eyebrow">404 · Wrong turn</span>
      <h1>We couldn’t find that page.</h1>
      <p>The link may be out of date, but the community board is still here.</p>
      <div className="error-boundary-actions">
        <Link className="button button-primary" to="/browse"><Search size={16} />Browse reports</Link>
        <Link className="button button-outline" to="/"><ArrowLeft size={16} />Go Home <ArrowRight size={15} /></Link>
      </div>
    </section>
  )
}

export default NotFoundPage
