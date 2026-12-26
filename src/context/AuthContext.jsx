import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext.js'
import { supabase } from '../lib/supabaseClient.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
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
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) throw signInError
    setSession(data.session)
    setUser(data.user)
    return data
  }, [])

  const signOut = useCallback(async () => {
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) throw signOutError
    setSession(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, session, loading, error, signUp, signIn, signOut }),
    [user, session, loading, error, signUp, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
