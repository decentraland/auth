import type { ErrorEvent } from '@sentry/react'

/**
 * The `@walletconnect/sign-client` method that throws for a stale session topic. Browsers name the
 * frame `isValidSessionTopic` (Safari, Firefox), `<MinifiedClass>.isValidSessionTopic` (Chrome), or
 * prefix either with `async ` for an async frame. The name survives minification because the bundler
 * does not mangle property names.
 */
const WALLETCONNECT_SESSION_TOPIC_FRAME_REGEX = /(^|[.\s])isValidSessionTopic$/

/**
 * Sentry `beforeSend` filter — drops events that are not actionable application faults.
 *
 * Separated from `sentry.ts` so the rules can be unit-tested without importing the
 * side-effectful `init()` call (which references `import.meta.env`).
 */
export function beforeSend(event: ErrorEvent): ErrorEvent | null {
  // Filter out exceptions from GTM and STAG
  if (
    event.exception?.values?.some(exception =>
      exception.stacktrace?.frames?.some(frame => frame.filename?.includes('gtm') || frame.filename?.includes('stag'))
    )
  ) {
    return null
  }
  // Filter out clipboard errors when the document is not focused
  if (
    event.exception?.values?.some(exception => exception.type === 'DOMException' && exception.value?.includes('Document is not focused'))
  ) {
    return null
  }
  // Filter out "JS idle timeout exceeded" errors from third-party scripts
  if (
    event.exception?.values?.some(
      exception => exception.value?.includes('idle timeout exceeded') && exception.stacktrace?.frames?.every(frame => !frame.in_app)
    )
  ) {
    return null
  }
  // Filter out WalletConnect stale-session-topic errors.
  // The relay may deliver a message after the local session has been removed (disconnect, expiry,
  // cleared storage). The sign-client's isValidSessionTopic throws, and because the throw is
  // inside the library's own onRelayMessage handler, it surfaces as an unhandled rejection with
  // no application frames — there is nothing for us to catch or fix.
  // beforeSend runs in the browser, before Sentry resolves source maps: the frames carry the
  // minified bundle URL as `filename` and no `module`, so the library's path is not visible here.
  // The sign-client's method name survives minification, and that is what matches production
  // events; the module and filename checks only cover unbundled or symbolicated frames.
  if (
    event.exception?.values?.some(
      exception =>
        exception.value?.includes("session topic doesn't exist") &&
        exception.stacktrace?.frames?.some(
          frame =>
            frame.module?.includes('walletconnect') ||
            frame.filename?.includes('walletconnect') ||
            WALLETCONNECT_SESSION_TOPIC_FRAME_REGEX.test(frame.function ?? '')
        )
    )
  ) {
    return null
  }
  return event
}
