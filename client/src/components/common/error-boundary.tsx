import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from './empty-state'

interface State {
  error: Error | null
}

/** Shows a recoverable message instead of a blank screen when a page crashes. Remount (key) to reset. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <EmptyState title="Trang này gặp lỗi" description={this.state.error.message}>
        <Button onClick={() => this.setState({ error: null })}>Thử lại</Button>
        <Button variant="outline" onClick={() => window.location.assign('/')}>
          Về trang chủ
        </Button>
      </EmptyState>
    )
  }
}
