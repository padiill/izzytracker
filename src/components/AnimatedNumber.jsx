import { useState, useEffect, useRef } from 'react'
import { formatRp } from '../utils/format'

function AnimatedNumber({ value = 0, prefix = '', hidden = false, hiddenText = 'Rp ••••••••' }) {
  const [display, setDisplay] = useState(value)
  const prevRef = useRef(value)

  useEffect(() => {
    const start = prevRef.current
    const end = Number(value) || 0
    if (start === end) {
      setDisplay(end)
      return
    }

    const duration = 450
    const startTime = performance.now()
    let rafId

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(start + (end - start) * eased))
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevRef.current = end
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value])

  if (hidden) return <>{hiddenText}</>
  return (
    <>
      {prefix}
      {formatRp(display)}
    </>
  )
}

export default AnimatedNumber
