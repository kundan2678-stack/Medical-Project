import { Component } from 'react'
import { AlertTriangle, Home, RefreshCw, RotateCcw } from 'lucide-react'
import { resetDemoData } from '../../services/storageService'

/**
 * Global React Error Boundary providing safe recovery options if an unexpected
 * rendering error occurs.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '', resetError: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
      resetError: '',
    }
  }

  componentDidCatch(error, info) {
    console.error('[MediQueue ErrorBoundary]', error, info)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleGoHome = () => {
    window.location.assign('/')
  }

  handleResetAndReload = () => {
    const result = resetDemoData()
    if (result?.ok) {
      window.location.assign('/login')
      return
    }
    this.setState({
      resetError:
        result?.error ||
        'Unable to reset browser demo data. Please check browser storage permissions.',
    })
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-text-primary">
        <div
          role="alert"
          className="w-full max-w-lg rounded-section border border-border bg-surface p-8 text-center shadow-card space-y-5"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error/10 text-error">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-error">
              Application Recovery
            </p>
            <h1 className="font-display text-2xl font-bold text-navy">
              Something went wrong
            </h1>
            <p className="text-sm text-text-muted">
              MediQueue caught an unexpected error so the screen wouldn&apos;t go blank.
              You can reload, return home, or reset your browser&apos;s demo data.
            </p>
            {this.state.errorMessage && (
              <p className="rounded-control border border-border bg-background px-3 py-2 font-mono text-xs text-text-muted">
                {this.state.errorMessage}
              </p>
            )}
            {this.state.resetError && (
              <p
                role="alert"
                className="rounded-control border border-error/30 bg-error/10 px-3 py-2 text-xs font-medium text-error"
              >
                {this.state.resetError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Reload Page</span>
            </button>

            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-background cursor-pointer"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Return Home</span>
            </button>

            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="inline-flex items-center gap-2 rounded-control bg-error px-4 py-2 text-sm font-medium text-white hover:bg-error/90 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
