export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 480 112" role="img" aria-label="TrainingBook">
      <g transform="translate(8 8)">
        <rect width="96" height="96" rx="26" fill="#3c3833" />
        <path d="M20 30c13-5 25-2 28 3v42c-5-6-16-8-28-3V30Z" fill="#d9d3c8" />
        <path d="M76 30c-13-5-25-2-28 3v42c5-6 16-8 28-3V30Z" fill="#f4f0e8" />
        <path d="M48 33v42" fill="none" stroke="#3c3833" strokeLinecap="round" strokeWidth="4" />
        <path d="M28 22h40M36 17v10M60 17v10M48 18v8" fill="none" stroke="#8a8175" strokeLinecap="round" strokeWidth="4" />
        <circle cx="28" cy="22" r="4" fill="#8a8175" />
        <circle cx="68" cy="22" r="4" fill="#8a8175" />
      </g>
      <text className="logo-word" x="124" y="59" fontSize="39" fontWeight="700" letterSpacing="-1.6">
        TrainingBook
      </text>
      <text className="logo-tag" x="126" y="84" fontSize="13" fontWeight="600" letterSpacing="2.1">
        PLANEJE · REGISTRE · EVOLUA
      </text>
    </svg>
  )
}
