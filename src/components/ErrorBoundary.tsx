import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F1EB] text-[#1F1916] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FAF8F5] border border-[#E5DDD2] rounded-2xl p-8 text-center shadow-sm">
            <h1 className="font-editorial text-2xl font-semibold text-[#5C1D24] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#6E625B] mb-6 leading-relaxed">
              We encountered an unexpected issue while rendering this page. Please refresh to restore your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#5C1D24] text-[#FAF8F5] text-sm font-medium hover:bg-[#451319] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
