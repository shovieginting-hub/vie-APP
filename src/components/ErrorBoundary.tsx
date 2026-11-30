import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string; path?: string };
        if (parsed?.error) {
          friendly = `Database access issue (${parsed.path || 'cloud'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-[2rem] p-8 shadow-[0_20px_50px_rgba(14,165,233,0.16)] text-center space-y-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-sky-600">
              V.I.E – ENGLISH LEARNING FOR KIDS
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Something went off the trail</h1>
            <p className="text-sm font-medium text-slate-600 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm shadow-[0_4px_0_#0284C7] active:translate-y-0.5 transition-all"
            >
              Reload V.I.E
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
