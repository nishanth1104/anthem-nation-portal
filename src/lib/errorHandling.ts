import { logger } from './logger';

/**
 * Custom application error class with additional context
 */
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';

    // Maintains proper stack trace for where error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }
}

/**
 * Standard error codes used throughout the application
 */
export const ErrorCodes = {
  // Database errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  DATABASE_CONNECTION_ERROR: 'DATABASE_CONNECTION_ERROR',
  RECORD_NOT_FOUND: 'RECORD_NOT_FOUND',
  DUPLICATE_RECORD: 'DUPLICATE_RECORD',

  // Authentication errors
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR: 'AUTHORIZATION_ERROR',
  INVALID_TOKEN: 'INVALID_TOKEN',
  SESSION_EXPIRED: 'SESSION_EXPIRED',

  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',

  // Business logic errors
  INSUFFICIENT_CREDITS: 'INSUFFICIENT_CREDITS',
  OVERAGE_LIMIT_EXCEEDED: 'OVERAGE_LIMIT_EXCEEDED',
  INVALID_PROJECT_STATE: 'INVALID_PROJECT_STATE',
  INVALID_PIPELINE_TRANSITION: 'INVALID_PIPELINE_TRANSITION',

  // External service errors
  PAYMENT_ERROR: 'PAYMENT_ERROR',
  STORAGE_ERROR: 'STORAGE_ERROR',
  API_ERROR: 'API_ERROR',

  // Generic errors
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
} as const;

/**
 * Handles database errors consistently across the application
 * @param error - The error object from the database operation
 * @param operation - Description of the operation that failed
 * @param context - Additional context about the operation
 * @throws AppError with standardized error information
 */
export function handleDatabaseError(
  error: unknown,
  operation: string,
  context?: Record<string, unknown>
): never {
  logger.error(`Database error in ${operation}:`, error, context);

  // Check for common database error patterns
  if (error && typeof error === 'object' && 'code' in error) {
    const dbError = error as { code: string; message?: string };

    // PostgreSQL error codes
    switch (dbError.code) {
      case '23505': // unique_violation
        throw new AppError(
          'A record with this information already exists',
          ErrorCodes.DUPLICATE_RECORD,
          409,
          { operation, originalError: error, ...context }
        );

      case '23503': // foreign_key_violation
        throw new AppError(
          'Referenced record does not exist',
          ErrorCodes.VALIDATION_ERROR,
          400,
          { operation, originalError: error, ...context }
        );

      case '23502': // not_null_violation
        throw new AppError(
          'Required field is missing',
          ErrorCodes.MISSING_REQUIRED_FIELD,
          400,
          { operation, originalError: error, ...context }
        );
    }
  }

  // Check if it's a "not found" scenario
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: string }).message.toLowerCase();
    if (message.includes('not found') || message.includes('no rows')) {
      throw new AppError(
        `Record not found during ${operation}`,
        ErrorCodes.RECORD_NOT_FOUND,
        404,
        { operation, originalError: error, ...context }
      );
    }
  }

  // Generic database error
  throw new AppError(
    `Failed to ${operation}`,
    ErrorCodes.DATABASE_ERROR,
    500,
    { operation, originalError: error, ...context }
  );
}

/**
 * Handles authentication errors
 */
export function handleAuthError(
  error: unknown,
  operation: string,
  context?: Record<string, unknown>
): never {
  logger.error(`Auth error in ${operation}:`, error, context);

  throw new AppError(
    `Authentication failed: ${operation}`,
    ErrorCodes.AUTHENTICATION_ERROR,
    401,
    { operation, originalError: error, ...context }
  );
}

/**
 * Handles authorization/permission errors
 */
export function handleAuthorizationError(
  operation: string,
  context?: Record<string, unknown>
): never {
  logger.error(`Authorization error in ${operation}:`, context);

  throw new AppError(
    `You do not have permission to ${operation}`,
    ErrorCodes.AUTHORIZATION_ERROR,
    403,
    { operation, ...context }
  );
}

/**
 * Handles validation errors
 */
export function handleValidationError(
  message: string,
  field?: string,
  context?: Record<string, unknown>
): never {
  logger.error('Validation error:', message, { field, ...context });

  throw new AppError(
    message,
    ErrorCodes.VALIDATION_ERROR,
    400,
    { field, ...context }
  );
}

/**
 * Handles external API errors (payment, storage, etc.)
 */
export function handleExternalServiceError(
  service: string,
  error: unknown,
  operation: string,
  context?: Record<string, unknown>
): never {
  logger.error(`${service} error in ${operation}:`, error, context);

  throw new AppError(
    `External service error: ${service}`,
    ErrorCodes.API_ERROR,
    502,
    { service, operation, originalError: error, ...context }
  );
}

/**
 * Type guard to check if an error is an AppError
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/**
 * Extracts a user-friendly error message from any error type
 */
export function getErrorMessage(error: unknown): string {
  if (isAppError(error)) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'An unexpected error occurred';
}

/**
 * Safely stringifies an error object for logging
 */
export function stringifyError(error: unknown): string {
  if (error instanceof Error) {
    return JSON.stringify({
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...(isAppError(error) ? {
        code: error.code,
        statusCode: error.statusCode,
        context: error.context,
      } : {}),
    }, null, 2);
  }

  return JSON.stringify(error, null, 2);
}
