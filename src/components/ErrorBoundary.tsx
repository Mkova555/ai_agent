import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Došlo je do neočekivane pogreške.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100">
          <div className="max-w-lg w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-semibold">Greška u aplikaciji</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Aplikacija je naišla na pogrešku prilikom obrade podataka.
            </p>
            <pre className="text-xs font-mono bg-slate-100 dark:bg-slate-950 p-3 rounded-lg overflow-auto max-h-40 text-rose-700 dark:text-rose-400">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Ponovno učitaj
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
