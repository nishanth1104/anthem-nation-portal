import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import AppEditor from "./AppEditor.tsx";
import { EditorErrorBoundary } from "./components/ErrorBoundary";
import "./index.css";

// Initialize Sentry in production
if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: true,
        blockAllMedia: true,
      }),
    ],
    // Performance Monitoring
    tracesSampleRate: 0.1,
    // Session Replay
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  });
}

createRoot(document.getElementById("root")!).render(
  <EditorErrorBoundary>
    <AppEditor />
  </EditorErrorBoundary>
);
