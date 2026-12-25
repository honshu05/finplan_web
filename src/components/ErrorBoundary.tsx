import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  }

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Uncaught application error:', error, errorInfo)
  }

  private handleReload = (): void => {
    window.location.reload()
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          aria-live="assertive"
          className="min-h-screen w-full flex items-center justify-center bg-[#05070A] text-white px-6"
        >
          <section className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-xl">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#8E9AAF]">
              The app hit an unexpected problem and could not finish rendering.
              Reload the page to try again.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#00F2FE] px-5 py-2.5 text-sm font-semibold text-[#05070A] transition hover:bg-[#4facfe] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00F2FE] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070A]"
            >
              Reload app
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
