import { useEffect, useRef } from 'react'

function DynamicBackground() {
  const spotlightRef = useRef(null)

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return undefined

    let frameId = 0
    let targetX = window.innerWidth * 0.5
    let targetY = window.innerHeight * 0.25
    let currentX = targetX
    let currentY = targetY

    const update = () => {
      currentX += (targetX - currentX) * 0.08
      currentY += (targetY - currentY) * 0.08
      if (spotlightRef.current) {
        spotlightRef.current.style.setProperty('--mx', `${currentX.toFixed(1)}px`)
        spotlightRef.current.style.setProperty('--my', `${currentY.toFixed(1)}px`)
      }
      if (Math.abs(targetX - currentX) > 0.4 || Math.abs(targetY - currentY) > 0.4) {
        frameId = window.requestAnimationFrame(update)
      } else {
        frameId = 0
      }
    }

    const handlePointerMove = (event) => {
      targetX = event.clientX
      targetY = event.clientY
      if (!frameId) {
        frameId = window.requestAnimationFrame(update)
      }
    }

    if (spotlightRef.current) {
      spotlightRef.current.style.setProperty('--mx', `${currentX}px`)
      spotlightRef.current.style.setProperty('--my', `${currentY}px`)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      if (frameId) window.cancelAnimationFrame(frameId)
    }
  }, [])

  return (
    <div className="dynamic-bg" aria-hidden="true">
      <div className="dynamic-bg-aurora">
        <span className="aurora-orb aurora-orb-1" />
        <span className="aurora-orb aurora-orb-2" />
        <span className="aurora-orb aurora-orb-3" />
        <span className="aurora-orb aurora-orb-4" />
      </div>
      <div className="dynamic-bg-spotlight" ref={spotlightRef} />
      <div className="dynamic-bg-grid" />
      <div className="dynamic-bg-noise" />
      <div className="dynamic-bg-vignette" />
    </div>
  )
}

export default DynamicBackground
