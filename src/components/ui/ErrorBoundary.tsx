import React from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    // Log safely without exposing stack traces in the visitor UI
    console.error('Handled interface boundary error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-8 max-w-xl rounded-lg border border-[#E8E4DC]/15 bg-[#16191E] p-6 text-center">
          <h2 className="font-display text-2xl text-[#E8E4DC]">
            {this.props.fallbackTitle ?? 'Section Temporarily Unavailable'}
          </h2>
          <p className="mt-2 text-sm text-[#A39E93]">
            An unexpected rendering issue occurred in this panel. Your saved specimens and
            preferences remain intact.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#C89B54]/40 bg-[#C89B54]/15 px-4 py-2 text-sm font-medium text-[#E8E4DC] transition-colors hover:bg-[#C89B54]/25"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reload Section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
