import { useCallback, useEffect, useMemo, useState } from 'react'
import { useToast } from '../hooks/useToast.js'
import { ThemeContext } from './themeContext.js'

const STORAGE_KEY = 'foundit-theme'
const THEME_COLORS = { light: '#f5f7fc', dark: '#0a1020' }

function getStoredPreference() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

function getSystemThemeIsLight() {
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches
  } catch {
    return false
  }
}

function resolveTheme(preference, systemThemeIsLight) {
  if (preference === 'system') return systemThemeIsLight ? 'light' : 'dark'
  return preference
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(getStoredPreference)
  const [systemThemeIsLight, setSystemThemeIsLight] = useState(getSystemThemeIsLight)
  const { error: showError } = useToast()
  const resolvedTheme = useMemo(
    () => resolveTheme(preference, systemThemeIsLight),
    [preference, systemThemeIsLight],
  )

  const setTheme = useCallback((nextPreference) => {
    if (nextPreference !== 'system' && nextPreference !== 'light' && nextPreference !== 'dark') {
      throw new Error('Theme preference must be system, light, or dark.')
    }

    try {
      if (nextPreference === 'system') {
        window.localStorage.removeItem(STORAGE_KEY)
      } else {
        window.localStorage.setItem(STORAGE_KEY, nextPreference)
      }
    } catch (storageError) {
      console.error('Unable to persist the theme preference.', storageError)
      showError('Theme changed for this tab, but could not be saved.')
    }
    if (nextPreference === 'system') setSystemThemeIsLight(getSystemThemeIsLight())
    setPreference(nextPreference)
  }, [showError])

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'light' ? 'dark' : 'light')
  }, [resolvedTheme, setTheme])

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    const themeColor = document.querySelector('meta[name="theme-color"]')
    if (themeColor) themeColor.setAttribute('content', THEME_COLORS[resolvedTheme])
  }, [resolvedTheme])

  useEffect(() => {
    if (preference !== 'system') return undefined
    if (typeof window.matchMedia !== 'function') return undefined

    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)')
    const handleChange = (event) => setSystemThemeIsLight(event.matches)
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }

    mediaQuery.addListener(handleChange)
    return () => mediaQuery.removeListener(handleChange)
  }, [preference])

  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      const nextPreference = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'system'
      if (nextPreference === 'system') setSystemThemeIsLight(getSystemThemeIsLight())
      setPreference(nextPreference)
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const value = useMemo(
    () => ({ preference, resolvedTheme, setTheme, toggleTheme }),
    [preference, resolvedTheme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
