import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext.js'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js'
import { updateProfileDisplayName } from '../services/claimsService.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState(
    isSupabaseConfigured ? '' : 'Demo mode: connect Supabase to enable accounts and publishing.',
  )

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined
    }
    let active = true
    let authEventReceived = false
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      authEventReceived = true
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setLoading(false)
    })

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError && !authEventReceived) {
        setError(sessionError.message)
      } else if (!authEventReceived) {
        setSession(data.session)
        setUser(data.session?.user ?? null)
      }
      setLoading(false)
    }).catch((sessionError) => {
      if (!active) return
      setError(sessionError.message || 'Unable to check your sign-in session.')
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const signUp = useCallback(async ({ email, password, fullName }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Demo mode is read-only. Connect Supabase to enable accounts.')
    }
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (signUpError) throw signUpError
    if (data.session) {
      setSession(data.session)
      setUser(data.session.user)
    }
    return data
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Demo mode is read-only. Connect Supabase to enable sign-in.')
    }
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) throw signInError
    setSession(data.session)
    setUser(data.user)
    return data
  }, [])

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setSession(null)
      setUser(null)
      return
    }
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) throw signOutError
    setSession(null)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async ({ fullName, bio, location, avatarColor }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Demo mode is read-only. Connect Supabase to update profiles.')
    }
    const { data, error: updateError } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
        profile_bio: bio.trim(),
        profile_location: location.trim(),
        avatar_color: avatarColor,
      },
    })
    if (updateError) throw updateError
    await updateProfileDisplayName(user, fullName)
    setUser(data.user)
    setSession((current) => current ? { ...current, user: data.user } : current)
    return data.user
  }, [user])

  const updatePassword = useCallback(async (password) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Demo mode is read-only. Connect Supabase to update passwords.')
    }
    const { data, error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) throw updateError
    setUser(data.user)
    setSession((current) => current ? { ...current, user: data.user } : current)
  }, [])

  const value = useMemo(
    () => ({ user, session, loading, error, signUp, signIn, signOut, updateProfile, updatePassword }),
    [user, session, loading, error, signUp, signIn, signOut, updateProfile, updatePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
