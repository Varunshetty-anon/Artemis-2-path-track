import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="w-full h-full flex items-center justify-center bg-background">
          <div className="glass-panel p-8 max-w-md text-center">
            <div className="text-2xl mb-3">🛸</div>
            <h3 className="text-lg font-semibold text-foreground mb-2">3D Scene Error</h3>
            <p className="text-sm text-muted-foreground mb-4">
              The 3D viewport encountered an issue. This may be due to WebGL compatibility.
            </p>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-4 py-2 rounded-lg bg-primary/20 text-primary text-sm font-medium hover:bg-primary/30 transition-smooth cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
