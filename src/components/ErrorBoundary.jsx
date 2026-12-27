import { Component } from 'react'
import { ArrowRight, RotateCw } from 'lucide-react'

class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('FoundIt encountered an unexpected error.', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-boundary-page">
          <div className="error-boundary-card">
            <span className="eyebrow">A small detour</span>
            <h1>Something went wrong.</h1>
            <p>FoundIt hit an unexpected problem. Reload the page or head back home to continue.</p>
            <div className="error-boundary-actions">
              <button className="button button-primary" onClick={() => window.location.reload()} type="button"><RotateCw size={16} />Reload page</button>
              <a className="button button-outline" href="/"><ArrowRight size={16} />Go Home</a>
            </div>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
