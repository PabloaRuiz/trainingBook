import { useEffect, useRef, useState } from 'react'

export const SPLASH_SESSION_KEY = 'trainingbook.splash.v1'
export const SPLASH_FADE_MS = 300
export const SPLASH_FALLBACK_MS = 3800
export const SPLASH_REDUCED_MS = 700
export const SPLASH_VIDEO_POSTER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3Crect width='1' height='1' fill='%23000000'/%3E%3C/svg%3E"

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
  const videoRef = useRef<HTMLVideoElement>(null)
  const [leaving, setLeaving] = useState(false)
  const [videoReady, setVideoReady] = useState(false)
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

  function revealVideo() {
    setVideoReady(true)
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

  useEffect(() => {
    if (reduced) return
    const video = videoRef.current
    if (!video) return

    video.defaultMuted = true
    video.muted = true
    try {
      const playback = video.play()
      if (playback) void playback.catch(() => {})
    } catch {
      // O fundo preto cobre o vídeo até o primeiro frame.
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
          ref={videoRef}
          className={videoReady ? 'splash-video splash-video-ready' : 'splash-video'}
          src={videoSrc}
          poster={SPLASH_VIDEO_POSTER}
          controls={false}
          autoPlay
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          aria-hidden="true"
          preload="auto"
          onLoadedData={revealVideo}
          onPlaying={revealVideo}
          onEnded={beginLeave}
          onError={finish}
        />
      )}
    </div>
  )
}
