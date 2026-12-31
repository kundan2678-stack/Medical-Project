import { useId } from 'react'

/**
 * MediQueue brand mark: royal-blue rounded tile with teal corner arc and
 * white Q-ring enclosing a medical cross.
 */
function BrandLogo({ className = 'h-9 w-9 shrink-0' }) {
  const uid = useId()
  const bgId = `${uid}-bg`
  const clipId = `${uid}-clip`

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`rounded-control shadow-sm shadow-primary/25 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect width="64" height="64" rx="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="64" height="64" rx="14" fill={`url(#${bgId})`} />
        <path d="M 38 66 Q 55 56 66 36" stroke="#0D9488" strokeWidth="6" fill="none" />
        <path
          d="M 48 41.6 A 20 20 0 1 0 42.2 47.6 Q 44.5 51.2 49.6 51.6"
          stroke="#FFFFFF"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <rect x="26.8" y="19.5" width="8.4" height="23" rx="2.4" fill="#FFFFFF" />
        <rect x="19.5" y="26.8" width="23" height="8.4" rx="2.4" fill="#FFFFFF" />
      </g>
    </svg>
  )
}

export default BrandLogo
