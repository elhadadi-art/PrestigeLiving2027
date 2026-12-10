// Single entry point for client-side error reporting. Plug a monitoring service
// (Sentry, Datadog, etc.) in here when the site needs one.
export function reportError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  console.error(error, { route: window.location.pathname, ...context });
}
