import { useContext } from 'react'
import { SavedFeaturesContext } from '../context/savedFeaturesContext.js'

export function useSavedFeatures() {
  const value = useContext(SavedFeaturesContext)
  if (!value) throw new Error('useSavedFeatures must be used within SavedFeaturesProvider')
  return value
}
