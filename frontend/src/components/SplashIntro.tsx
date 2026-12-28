import { useEffect, useRef, useState } from 'react'

export const SPLASH_SESSION_KEY = 'trainingbook.splash.v1'
export const SPLASH_FADE_MS = 300
export const SPLASH_FALLBACK_MS = 3800
export const SPLASH_REDUCED_MS = 700

export function hasSeenSplash() {
  try {
    return sessionStorage.getItem(SPLASH_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function markSplashSeen() {
  try {
    sessionStorage.setItem(SPLASH_SESSION_KEY, '1')
  } catch {
    // A sessão segue sem o splash se o armazenamento não estiver disponível.
  }
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function SplashIntro({ onDone }: { onDone: () => void }) {
  const finished = useRef(false)
  const leaveTimer = useRef<number | null>(null)
  const [leaving, setLeaving] = useState(false)
  const reduced = prefersReducedMotion()
  const videoSrc = `${import.meta.env.BASE_URL}splash-discobolo.mp4`

  function finish() {
    if (finished.current) return
    finished.current = true
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current)
      leaveTimer.current = null
    }
    markSplashSeen()
    onDone()
  }

  function beginLeave() {
    if (finished.current || leaveTimer.current !== null) return
    setLeaving(true)
    leaveTimer.current = window.setTimeout(finish, SPLASH_FADE_MS)
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (reduced) beginLeave()
      else finish()
    }, reduced ? SPLASH_REDUCED_MS : SPLASH_FALLBACK_MS)

    return () => {
      window.clearTimeout(timeout)
      if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current)
    }
  }, [reduced])

  const className = ['splash', reduced ? 'splash-reduced' : '', leaving ? 'splash-leaving' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className} role="dialog" aria-label="Abertura do TrainingBook" onClick={finish}>
      {reduced ? (
        <div className="splash-welcome">
          <p className="splash-hello">Bem-vindo</p>
          <p className="splash-brand">TRAININGBOOK</p>
        </div>
      ) : (
        <video
          className="splash-video"
          src={videoSrc}
          autoPlay
          muted
          playsInline
          preload="auto"
          onEnded={beginLeave}
          onError={finish}
        />
      )}
    </div>
  )
}
