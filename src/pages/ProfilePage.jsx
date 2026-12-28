import { ArrowRight, Check, KeyRound, MapPin, Palette, ShieldCheck, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { useItems } from '../hooks/useItems.js'

const AVATAR_COLORS = [
  { value: 'violet', label: 'Violet', color: '#9b7bff' },
  { value: 'blue', label: 'Blue', color: '#60a5fa' },
  { value: 'teal', label: 'Teal', color: '#34d399' },
  { value: 'rose', label: 'Rose', color: '#fb7185' },
  { value: 'amber', label: 'Amber', color: '#fbbf24' },
]

function ProfilePage() {
  const { user, updateProfile, updatePassword } = useAuth()
  const { refreshItems } = useItems()
  const [fullName, setFullName] = useState(user.user_metadata?.full_name || '')
  const [bio, setBio] = useState(user.user_metadata?.profile_bio || '')
  const [location, setLocation] = useState(user.user_metadata?.profile_location || '')
  const [avatarColor, setAvatarColor] = useState(user.user_metadata?.avatar_color || 'violet')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const initials = fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?'
  const selectedColor = AVATAR_COLORS.find((option) => option.value === avatarColor) || AVATAR_COLORS[0]

  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await updateProfile({ fullName, bio, location, avatarColor })
      await refreshItems()
      setNotice('Profile saved. Your display name will appear on new reports and conversations.')
    } catch (saveError) {
      const message = saveError?.code === '42501' || saveError?.message?.toLowerCase().includes('permission')
        ? 'Your profile was updated, but existing conversation names could not be synchronized. Run supabase/profile_name_sync.sql in the Supabase SQL Editor, then save again.'
        : saveError.message || 'Unable to save your profile.'
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  async function savePassword(event) {
    event.preventDefault()
    setPasswordSaving(true)
    setError('')
    setNotice('')
    try {
      await updatePassword(password)
      setPassword('')
      setNotice('Password updated.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to update your password.')
    } finally {
      setPasswordSaving(false)
    }
  }

  return <>
    <title>Profile — FoundIt</title>
    <section className="container profile-page">
      <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>Profile</span></div>
      <div className="profile-hero">
        <div className="profile-page-heading"><span className="eyebrow">Your account</span><h1>Profile &amp; settings</h1><p>Set how you appear to the FoundIt community and manage account access.</p></div>
        <div className="profile-hero-preview">
          <span className="avatar profile-avatar profile-custom-avatar" style={{ '--profile-avatar-color': selectedColor.color }}>{initials}</span>
          <div className="profile-hero-copy"><span>Community profile preview</span><strong>{fullName.trim() || 'Your name'}</strong><small>{bio.trim() || 'Your introduction will appear here.'}</small></div>
        </div>
      </div>
      {notice && <p className="profile-feedback profile-feedback-success" role="status"><Check size={16} />{notice}</p>}
      {error && <p className="profile-feedback profile-feedback-error" role="alert">{error}</p>}
      <div className="profile-layout">
        <main className="profile-settings-main">
          <form className="profile-panel" onSubmit={saveProfile}>
            <div className="profile-panel-heading"><span className="profile-panel-icon"><UserRound size={18} /></span><div><h2>Community profile</h2><p>These details help people recognize you in reports and conversations.</p></div></div>
            <label className="form-field"><span>Display name <b>*</b></span><input autoComplete="name" maxLength="80" onChange={(event) => setFullName(event.target.value)} required value={fullName} /></label>
            <label className="form-field"><span>About you</span><textarea maxLength="240" onChange={(event) => setBio(event.target.value)} placeholder="A short introduction for your community profile" rows="3" value={bio} /><small>{bio.length}/240</small></label>
            <label className="form-field"><span>Community or area</span><input autoComplete="address-level2" maxLength="80" onChange={(event) => setLocation(event.target.value)} placeholder="For example, North Campus" value={location} /><small><MapPin size={12} /> This is optional. Avoid sharing a home address.</small></label>
            <fieldset className="avatar-color-options"><legend><Palette size={14} /> Avatar color</legend><div>{AVATAR_COLORS.map((option) => <button aria-label={`${option.label} avatar color`} aria-pressed={avatarColor === option.value} className={avatarColor === option.value ? 'avatar-color-choice selected' : 'avatar-color-choice'} key={option.value} onClick={() => setAvatarColor(option.value)} style={{ '--choice-color': option.color }} type="button"><span /></button>)}</div></fieldset>
            <button className="button button-primary" disabled={saving || !fullName.trim()} type="submit">{saving ? 'Saving…' : 'Save profile'} <ArrowRight size={15} /></button>
          </form>
          <form className="profile-panel" onSubmit={savePassword}>
            <div className="profile-panel-heading"><span className="profile-panel-icon"><KeyRound size={18} /></span><div><h2>Change password</h2><p>Use at least 6 characters. Your password is handled securely by Supabase.</p></div></div>
            <label className="form-field"><span>New password</span><input autoComplete="new-password" minLength="6" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
            <button className="button button-outline" disabled={passwordSaving || password.length < 6} type="submit">{passwordSaving ? 'Updating…' : 'Update password'}</button>
          </form>
        </main>
        <aside className="profile-settings-sidebar">
          <section className="profile-panel account-details-panel"><div className="profile-panel-heading"><span className="profile-panel-icon"><ShieldCheck size={18} /></span><div><h2>Account details</h2><p>Sign-in information</p></div></div><dl><dt>Email</dt><dd>{user.email}</dd><dt>Member since</dt><dd>{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(user.created_at))}</dd></dl><p className="profile-private-note">Your email and password are private. Your display name can appear on reports and conversations.</p></section>
          <section className="profile-panel profile-shortcuts"><h2>Quick links</h2><Link to="/dashboard">My reports <ArrowRight size={14} /></Link><Link to="/messages">Messages <ArrowRight size={14} /></Link><Link to="/report">Post a report <ArrowRight size={14} /></Link></section>
        </aside>
      </div>
    </section>
  </>
}

export default ProfilePage
