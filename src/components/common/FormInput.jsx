import { useId } from 'react'

/**
 * Accessible controlled form input with label, required indicator, and error state.
 */
function FormInput({
  label,
  hideLabel = false,
  type = 'text',
  value,
  onChange,
  error = '',
  required = false,
  placeholder = '',
  id,
  name,
  disabled = false,
  className = '',
  min,
  max,
  step,
  maxLength,
  inputMode,
  autoComplete,
  onKeyDown,
  onPaste,
  onWheel,
  ...rest
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const errorId = `${inputId}-error`
  const hasError = Boolean(error)

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className={
            hideLabel ? 'sr-only' : 'block text-sm font-medium text-text-primary'
          }
        >
          {label}
          {!hideLabel && required && (
            <span className="ml-1 text-error" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <input
        id={inputId}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        maxLength={maxLength}
        inputMode={inputMode}
        autoComplete={autoComplete}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onWheel={onWheel}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        {...rest}
        className={`w-full rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted/70 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-background disabled:opacity-70 ${
          hasError
            ? 'border-error focus:border-error focus:ring-error/25'
            : 'border-border focus:border-primary focus:ring-primary/25'
        }`}
      />
      {hasError && (
        <p id={errorId} role="alert" className="text-xs font-medium text-error">
          {error}
        </p>
      )}
    </div>
  )
}

export default FormInput
