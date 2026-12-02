import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

import { captureError } from '../lib/sentry';
interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
  resetKey?: any;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    captureError(error, { componentStack: errorInfo.componentStack });

    // If chunk loading failed (e.g. after a new deployment or network drop),
    // automatically reload once so the user gets the fresh version
    const isChunkError =
      error?.name === 'ChunkLoadError' ||
      error?.message?.includes('dynamically imported module') ||
      error?.message?.includes('Loading chunk') ||
      error?.message?.includes('Failed to fetch');

    if (isChunkError) {
      const hasReloaded = window.sessionStorage.getItem('chunk_error_reloaded');
      if (!hasReloaded) {
        window.sessionStorage.setItem('chunk_error_reloaded', 'true');
        window.location.reload();
      }
    }
  }

  public componentDidUpdate(prevProps: Props) {
    // If user navigated to a different screen or resetKey changed, reset error state
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: undefined });
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleTryAgain = () => {
    this.setState({ hasError: false, error: undefined });
  };

  public render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center gap-4 bg-bg text-content">
            <div className="w-14 h-14 rounded-full bg-danger-soft border border-danger-border text-danger-text flex items-center justify-center">
              <AlertTriangle size={28} aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold tracking-tight">{"Something went wrong"}</h2>
            <p className="text-sm text-content-secondary max-w-[280px] leading-relaxed">
              {"It is not your fault. Please reload the app."}
            </p>
            <div className="flex flex-col-reverse gap-2 w-full max-w-[300px] mt-2">
              <button type="button" className="btn-secondary flex-1" onClick={this.handleTryAgain}>
                {"Try again"}
              </button>
              <button type="button" className="btn-primary flex-1" onClick={this.handleReload}>
                <RefreshCw size={20} aria-hidden="true" />
                {"Reload"}
              </button>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
