import React from 'react';
import { clearAroviaState } from '../../lib/storage';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected display error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="h-full w-full flex items-center justify-center p-6"
          style={{ background: 'var(--bg-top)', color: 'var(--text-primary)' }}
        >
          <div className="card-surface p-6 max-w-[360px] flex flex-col gap-3 text-center">
            <h1 className="text-[20px] font-bold m-0">Something paused unexpectedly</h1>
            <p className="text-muted-arovia m-0">{this.state.message}</p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                className="btn-primary-sage flex-1"
                onClick={() => window.location.reload()}
              >
                Reload app
              </button>
              <button
                type="button"
                className="btn-outline-sage flex-1"
                onClick={() => {
                  clearAroviaState();
                  window.location.reload();
                }}
              >
                Reset data
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
