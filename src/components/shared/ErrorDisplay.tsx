import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AppError } from '@/lib/errorHandling';

interface ErrorDisplayProps {
  error: Error | AppError;
  onRetry?: () => void;
  className?: string;
}

/**
 * Error message display component with user-friendly messages
 * Handles both generic errors and AppError instances
 */
export default function ErrorDisplay({
  error,
  onRetry,
  className
}: ErrorDisplayProps) {
  // Extract user-friendly message
  const getMessage = () => {
    if (error instanceof AppError) {
      return error.message;
    }
    return error.message || 'An unexpected error occurred. Please try again.';
  };

  // Get error title
  const getTitle = () => {
    if (error instanceof AppError) {
      switch (error.code) {
        case 'AUTH_ERROR':
          return 'Authentication Error';
        case 'DATABASE_ERROR':
          return 'Database Error';
        case 'VALIDATION_ERROR':
          return 'Validation Error';
        case 'NOT_FOUND':
          return 'Not Found';
        case 'PERMISSION_DENIED':
          return 'Permission Denied';
        default:
          return 'Error';
      }
    }
    return 'Error';
  };

  return (
    <Alert variant="destructive" className={className}>
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>{getTitle()}</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <span>{getMessage()}</span>
        {onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="w-fit"
          >
            Try Again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
