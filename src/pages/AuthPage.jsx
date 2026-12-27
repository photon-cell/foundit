import { ArrowRight, Check, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

function getRedirectPath(from) {
  if (typeof from === 'string') return from
  if (from?.pathname) return `${from.pathname}${from.search || ''}${from.hash || ''}`
  return '/dashboard'
}

function getFriendlyError(error) {
  const message = error?.message || ''
  if (message === 'Invalid login credentials') return 'That email and password combination did not match.'
  if (message.toLowerCase().includes('already registered')) return 'An account already exists for this email. Try signing in.'
  return message || 'We could not complete that request. Please try again.'
}

function AuthPage() {
  const { user, loading, error: sessionError, signIn, signUp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mode, setMode] = useState('sign-in')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const redirectPath = getRedirectPath(location.state?.from)
  const creatingAccount = mode === 'sign-up'

  if (!loading && user) return <Navigate to={redirectPath} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setConfirmation('')
    if (creatingAccount && !fullName.trim()) {
      setError('Enter your name to create an account.')
      return
    }
    if (!email.trim()) {
      setError('Enter your email address.')
      return
    }
    if (creatingAccount && password.length < 6) {
      setError('Use a password with at least 6 characters.')
      return
    }
    setSubmitting(true)

    try {
      if (creatingAccount) {
        const data = await signUp({ email: email.trim(), password, fullName: fullName.trim() })
        if (!data.session) {
          setConfirmation('Check your email for a verification link. After confirming, return here to sign in.')
          return
        }
      } else {
        await signIn({ email: email.trim(), password })
      }
      navigate(redirectPath, { replace: true })
    } catch (authError) {
      setError(getFriendlyError(authError))
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
    setConfirmation('')
  }

  return (
    <>
    <title>{creatingAccount ? 'Create an account — FoundIt' : 'Sign in — FoundIt'}</title>
    <div className="report-page">
      <div className="container auth-container">
        <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>{creatingAccount ? 'Create account' : 'Sign in'}</span></div>
        <div className="report-heading">
          <span className="eyebrow"><LockKeyhole size={13} /> Your FoundIt account</span>
          <h1>{creatingAccount ? 'Join the community.' : 'Welcome back.'}</h1>
          <p>{creatingAccount ? 'Create an account to share reports and help return lost things.' : 'Sign in to manage your reports and continue helping your community.'}</p>
        </div>
        <form className="report-form auth-form" onSubmit={handleSubmit}>
          <section className="form-section">
            <div className="auth-mode-switch" role="group" aria-label="Choose account action">
              <button type="button" className={!creatingAccount ? 'is-selected' : ''} aria-pressed={!creatingAccount} onClick={() => changeMode('sign-in')}>Sign in</button>
              <button type="button" className={creatingAccount ? 'is-selected' : ''} aria-pressed={creatingAccount} onClick={() => changeMode('sign-up')}>Create account</button>
            </div>
            {sessionError && <p className="auth-message auth-error" role="alert">{sessionError}</p>}
            {error && <p className="auth-message auth-error" role="alert">{error}</p>}
            {confirmation && <p className="auth-message auth-confirmation" role="status"><Check size={16} />{confirmation}</p>}
            {creatingAccount && (
              <label className="form-field auth-field">
                <span>Full name <b>*</b></span>
                <input autoComplete="name" maxLength="80" onChange={(event) => setFullName(event.target.value)} required value={fullName} />
              </label>
            )}
            <label className="form-field auth-field">
              <span>Email address <b>*</b></span>
              <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
            </label>
            <label className="form-field auth-field">
              <span>Password <b>*</b></span>
              <input autoComplete={creatingAccount ? 'new-password' : 'current-password'} minLength={creatingAccount ? 6 : undefined} onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
              {creatingAccount && <small>Use at least 6 characters.</small>}
            </label>
            <div className="form-submit-row auth-submit-row">
              <button className="button button-primary" disabled={submitting || loading} type="submit">
                {submitting ? 'Please wait…' : creatingAccount ? 'Create account' : 'Sign in'} <ArrowRight size={16} />
              </button>
              <span><LockKeyhole size={14} /> Your password is handled securely by Supabase.</span>
            </div>
          </section>
        </form>
      </div>
    </div>
    </>
  )
}

export default AuthPage
