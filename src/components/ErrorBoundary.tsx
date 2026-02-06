import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { logger } from '@/lib/logger';
import { isAppError, getErrorMessage } from '@/lib/errorHandling';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  showDetails?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Root Error Boundary component that catches errors in the component tree
 * and displays a user-friendly error UI instead of crashing the app
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log the error to the logging service
    logger.error('Error caught by ErrorBoundary:', error, {
      componentStack: errorInfo.componentStack,
      errorInfo,
    });

    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleGoHome = (): void => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      const { fallbackTitle, fallbackMessage, showDetails } = this.props;
      const { error, errorInfo } = this.state;

      const errorMessage = getErrorMessage(error);
      const isCustomError = isAppError(error);

      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-background">
          <Card className="max-w-2xl w-full">
            <CardHeader>
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-8 w-8 text-destructive" />
                <div>
                  <CardTitle className="text-2xl">
                    {fallbackTitle || 'Something went wrong'}
                  </CardTitle>
                  <CardDescription>
                    {fallbackMessage || 'An unexpected error occurred in the application'}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="destructive">
                <AlertDescription className="text-sm">
                  {errorMessage}
                </AlertDescription>
              </Alert>

              {showDetails && import.meta.env.DEV && (
                <details className="text-sm">
                  <summary className="cursor-pointer font-medium mb-2">
                    Technical Details (Development Only)
                  </summary>
                  <div className="space-y-2 mt-2">
                    <div className="p-3 bg-muted rounded-md">
                      <p className="font-semibold text-xs text-muted-foreground mb-1">
                        Error Name:
                      </p>
                      <code className="text-xs">{error.name}</code>
                    </div>
                    <div className="p-3 bg-muted rounded-md">
                      <p className="font-semibold text-xs text-muted-foreground mb-1">
                        Error Message:
                      </p>
                      <code className="text-xs break-all">{error.message}</code>
                    </div>
                    {isCustomError && error.context && (
                      <div className="p-3 bg-muted rounded-md">
                        <p className="font-semibold text-xs text-muted-foreground mb-1">
                          Context:
                        </p>
                        <pre className="text-xs overflow-auto">
                          {JSON.stringify(error.context, null, 2)}
                        </pre>
                      </div>
                    )}
                    {error.stack && (
                      <div className="p-3 bg-muted rounded-md">
                        <p className="font-semibold text-xs text-muted-foreground mb-1">
                          Stack Trace:
                        </p>
                        <pre className="text-xs overflow-auto whitespace-pre-wrap">
                          {error.stack}
                        </pre>
                      </div>
                    )}
                    {errorInfo && errorInfo.componentStack && (
                      <div className="p-3 bg-muted rounded-md">
                        <p className="font-semibold text-xs text-muted-foreground mb-1">
                          Component Stack:
                        </p>
                        <pre className="text-xs overflow-auto whitespace-pre-wrap">
                          {errorInfo.componentStack}
                        </pre>
                      </div>
                    )}
                  </div>
                </details>
              )}

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={this.handleReset}
                  variant="default"
                  className="flex items-center gap-2"
                >
                  <RefreshCcw className="h-4 w-4" />
                  Try Again
                </Button>
                <Button
                  onClick={this.handleGoHome}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Home className="h-4 w-4" />
                  Go Home
                </Button>
              </div>

              <p className="text-xs text-muted-foreground pt-2">
                If this error persists, please contact support with the error details above.
              </p>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Specialized Error Boundary for the Dashboard section
 */
export const DashboardErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    fallbackTitle="Dashboard Error"
    fallbackMessage="There was a problem loading your dashboard"
    showDetails={true}
  >
    {children}
  </ErrorBoundary>
);

/**
 * Specialized Error Boundary for Projects section
 */
export const ProjectsErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    fallbackTitle="Projects Error"
    fallbackMessage="There was a problem with your projects"
    showDetails={true}
  >
    {children}
  </ErrorBoundary>
);

/**
 * Specialized Error Boundary for the Editor Portal
 */
export const EditorErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    fallbackTitle="Editor Portal Error"
    fallbackMessage="There was a problem in the editor portal"
    showDetails={true}
  >
    {children}
  </ErrorBoundary>
);

/**
 * Specialized Error Boundary for the Admin Panel
 */
export const AdminErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary
    fallbackTitle="Admin Panel Error"
    fallbackMessage="There was a problem in the admin panel"
    showDetails={true}
  >
    {children}
  </ErrorBoundary>
);
