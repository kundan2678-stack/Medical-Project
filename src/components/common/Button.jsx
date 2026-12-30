import { Loader2 } from 'lucide-react'

const VARIANT_CLASSES = {
  primary:
    'bg-primary text-white hover:bg-primary/90 focus-visible:ring-primary/40 border border-transparent',
  secondary:
    'bg-secondary text-white hover:bg-secondary/90 focus-visible:ring-secondary/40 border border-transparent',
  outline:
    'bg-surface text-text-primary border border-border hover:bg-background focus-visible:ring-primary/30',
  danger:
    'bg-error text-white hover:bg-error/90 focus-visible:ring-error/40 border border-transparent',
  ghost:
    'bg-transparent text-text-primary hover:bg-border/50 focus-visible:ring-primary/30 border border-transparent',
}

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-5 py-2.5 text-base gap-2',
}

/**
 * Reusable MediQueue action button with variant, size, and loading states.
 */
function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  type = 'button',
  onClick,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading
  const variantClass = VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-control font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </button>
  )
}

export default Button
