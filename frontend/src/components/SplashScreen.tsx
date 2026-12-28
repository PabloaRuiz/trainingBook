import { useEffect, useRef } from 'react'

export const SPLASH_SESSION_KEY = 'trainingbook.splash.v1'
export const SPLASH_DURATION_MS = 1950
export const SPLASH_REDUCED_MS = 420

const ATHLETE_PATHS = [
  'M 61.5,15.4 L 95.9,17.1 L 105.2,18.7 L 106.8,19.3 L 106.3,20.4 L 111.7,19.3 L 125.9,20.4 L 131.4,23.1 L 136.3,28.0 L 141.2,41.6 L 141.8,35.6 L 140.1,30.7 L 146.7,33.5 L 153.8,32.4 L 159.8,21.4 L 168.0,16.0 L 176.7,15.4 L 180.5,16.5 L 184.4,18.7 L 190.4,25.8 L 192.0,30.2 L 190.9,41.6 L 188.7,45.5 L 182.7,49.8 L 180.0,55.8 L 177.3,54.2 L 167.4,60.2 L 164.7,59.7 L 159.8,52.6 L 158.1,44.4 L 154.9,53.1 L 147.2,58.6 L 157.6,58.6 L 162.5,63.5 L 168.0,64.0 L 172.9,72.2 L 174.0,82.6 L 171.3,93.0 L 171.8,108.3 L 169.1,126.8 L 151.6,153.6 L 146.1,165.6 L 140.1,169.4 L 134.1,171.6 L 129.8,171.6 L 134.7,165.0 L 136.3,156.3 L 128.1,162.3 L 134.7,151.9 L 144.5,146.5 L 153.2,123.0 L 160.9,114.8 L 160.3,113.7 L 156.5,115.9 L 154.9,106.6 L 154.9,88.6 L 159.8,91.9 L 156.5,84.2 L 158.1,82.6 L 144.0,87.5 L 137.4,87.5 L 130.8,84.2 L 130.3,85.3 L 136.3,89.7 L 118.3,101.2 L 116.7,111.0 L 105.7,93.0 L 105.2,94.6 L 110.6,108.3 L 92.6,94.1 L 87.7,91.3 L 85.0,91.3 L 100.8,106.1 L 93.2,105.0 L 93.7,106.6 L 104.6,109.9 L 118.3,118.1 L 133.0,129.6 L 143.4,140.5 L 141.8,144.8 L 133.0,150.3 L 129.2,155.2 L 102.5,145.4 L 88.3,137.2 L 77.3,132.8 L 71.3,127.4 L 68.1,120.8 L 67.5,109.9 L 69.7,101.7 L 82.3,79.9 L 92.1,58.6 L 101.9,45.5 L 108.5,44.4 L 110.1,62.9 L 113.4,68.9 L 117.2,71.7 L 112.8,61.9 L 113.4,41.6 L 112.3,38.9 L 102.5,30.2 L 101.9,31.3 L 107.4,38.4 L 89.4,35.1 L 71.3,27.5 L 69.7,28.0 L 71.3,29.6 L 60.4,30.2 L 59.9,24.2 L 56.0,16.5 L 61.0,16.0 Z',
  'M 127.0,160.1 L 126.5,165.0 L 132.5,162.9 L 127.6,171.1 L 126.5,173.8 L 127.6,174.9 L 137.4,173.2 L 142.3,171.1 L 120.5,202.7 L 115.6,212.5 L 116.7,216.9 L 124.8,224.0 L 98.1,224.6 L 97.0,224.0 L 97.5,220.7 L 107.4,202.2 L 115.0,174.9 L 118.8,168.3 L 126.5,160.7 Z',
  'M 113.9,168.9 L 110.1,178.1 L 106.8,193.4 L 91.0,203.8 L 83.9,210.4 L 80.1,221.3 L 70.2,218.6 L 65.9,208.7 L 65.3,204.4 L 79.5,197.8 L 93.7,184.2 L 100.3,176.0 L 113.4,169.4 Z',
]

const PARTICLES = Array.from({ length: 14 }, (_, index) => index)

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

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const finished = useRef(false)
  const reduced = prefersReducedMotion()

  function finish() {
    if (finished.current) return
    finished.current = true
    markSplashSeen()
    onDone()
  }

  useEffect(() => {
    const timeout = window.setTimeout(finish, reduced ? SPLASH_REDUCED_MS : SPLASH_DURATION_MS)
    return () => window.clearTimeout(timeout)
  }, [reduced])

  return (
    <div
      className={reduced ? 'splash splash-reduced' : 'splash'}
      role="dialog"
      aria-label="Abertura do TrainingBook"
      onClick={finish}
    >
      <div className="splash-stage" aria-hidden="true">
        <svg className="splash-athlete" viewBox="0 0 200 240">
          <g fill="currentColor" fillRule="evenodd">
            {ATHLETE_PATHS.map((path) => (
              <path key={path.slice(0, 24)} d={path} />
            ))}
          </g>
        </svg>
        <span className="splash-trail" />
        <span className="splash-disc" />
        <span className="splash-ring splash-ring-a" />
        <span className="splash-ring splash-ring-b" />
        {PARTICLES.map((index) => (
          <span
            key={index}
            className="splash-particle"
            style={{ ['--burst' as string]: `${index * (360 / PARTICLES.length)}deg` }}
          />
        ))}
      </div>
      <div className="splash-welcome">
        <p className="splash-hello">Bem-vindo</p>
        <p className="splash-brand">TRAININGBOOK</p>
        <span className="splash-rule" />
      </div>
    </div>
  )
}
