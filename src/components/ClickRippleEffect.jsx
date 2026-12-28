import { useEffect } from 'react'

const RIPPLE_SELECTOR = [
  '.button',
  '.btn-primary',
  '.btn-secondary',
  '.btn-ghost',
  '.btn-danger',
  '.search-submit',
  '.filter-tab',
  '.claim-tab',
  '.notification-bell',
  '.nav-signout',
  '.category-card',
  '.lost-found-banner',
  '.browse-view-toggle button',
  '.auth-mode-switch button',
  '.status-option',
  '.avatar-color-choice',
  '.icon-button',
  '.location-map-toggle',
].join(', ')

function ClickRippleEffect() {
  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return undefined

    const handlePointerDown = (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return

      const target = event.target instanceof Element
        ? event.target.closest(RIPPLE_SELECTOR)
        : null

      if (target && !target.disabled && target.getAttribute('aria-disabled') !== 'true') {
        const rect = target.getBoundingClientRect()
        const diameter = Math.max(rect.width, rect.height) * 2.15
        const ripple = document.createElement('span')
        ripple.className = 'ui-ripple'
        ripple.style.width = `${diameter}px`
        ripple.style.height = `${diameter}px`
        ripple.style.left = `${event.clientX - rect.left - diameter / 2}px`
        ripple.style.top = `${event.clientY - rect.top - diameter / 2}px`

        const isLight = target.classList.contains('button-light')
        if (isLight) ripple.classList.add('ui-ripple-dark')

        target.classList.add('ui-ripple-host')
        target.appendChild(ripple)
        ripple.addEventListener('animationend', () => ripple.remove(), { once: true })
        window.setTimeout(() => ripple.remove(), 700)
        return
      }

      // Subtle ambient ring on general canvas clicks (skip form inputs)
      const isInput = event.target instanceof Element
        && event.target.closest('input, textarea, select, [contenteditable="true"], .leaflet-container')
      if (isInput) return

      const pulse = document.createElement('span')
      pulse.className = 'click-pulse-ring'
      pulse.style.left = `${event.clientX}px`
      pulse.style.top = `${event.clientY}px`
      document.body.appendChild(pulse)
      pulse.addEventListener('animationend', () => pulse.remove(), { once: true })
      window.setTimeout(() => pulse.remove(), 600)
    }

    document.addEventListener('pointerdown', handlePointerDown, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [])

  return null
}

export default ClickRippleEffect
