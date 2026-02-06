import { Component, type ReactNode } from "react";
import { logger } from "@/lib/logger";
import { getErrorMessage } from "@/lib/errorHandling";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ClientErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    logger.error("Client portal error:", error, {
      componentStack: info.componentStack,
    });
  }

  render() {
    if (this.state.hasError && this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white p-8">
          <div className="max-w-lg w-full border-2 border-black p-8 bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <h1 className="text-2xl font-black uppercase tracking-tight mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-gray-600 mb-4">
              The client portal couldn’t load. Check the browser console for details.
            </p>
            <pre className="text-xs bg-gray-100 p-4 overflow-auto max-h-32 border border-gray-200 mb-4">
              {getErrorMessage(this.state.error)}
            </pre>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-4 py-2 bg-black text-white font-bold uppercase text-xs tracking-widest hover:bg-gray-800"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
