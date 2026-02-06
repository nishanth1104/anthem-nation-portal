import * as Sentry from "@sentry/react";

const isDev = import.meta.env.DEV;

export const logger = {
    log: (...args: unknown[]) => {
        if (isDev) console.log(...args);
    },
    error: (message: string, error?: unknown, context?: Record<string, unknown>) => {
        console.error(message, error, context);

        // Send to Sentry in production
        if (!isDev && error instanceof Error) {
            Sentry.captureException(error, {
                extra: {
                    message,
                    ...context,
                },
            });
        } else if (!isDev && typeof error === 'string') {
            Sentry.captureMessage(`${message}: ${error}`, {
                level: 'error',
                extra: context,
            });
        }
    },
    warn: (...args: unknown[]) => {
        if (isDev) console.warn(...args);
    },
};
