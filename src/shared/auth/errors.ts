class DifferentSenderError extends Error {
  constructor(
    public readonly address: string,
    public readonly sender: string
  ) {
    super(`The sender ${address} is different from the sender ${sender}`)
  }
}

class ExpiredRequestError extends Error {
  readonly skipReporting = true
  constructor(
    public readonly requestId: string,
    public readonly expiration?: string
  ) {
    super(`The request ${requestId} has expired${expiration ? ` at ${expiration}` : ''}`)
  }
}

class RequestNotFoundError extends Error {
  readonly skipReporting = true
  constructor(public readonly requestId: string) {
    super(`The request ${requestId} was not found`)
  }
}

class RequestFulfilledError extends Error {
  readonly skipReporting = true
  constructor(public readonly requestId: string) {
    super(`The request ${requestId} has already been fulfilled`)
  }
}

/**
 * Thrown when a request asks the user to sign a Decentraland identity-authorization
 * payload through a generic signing method (e.g. `personal_sign`). Allowing it would
 * hand the requester a valid auth chain that impersonates the user. No method is
 * exempt: identities are issued through `POST /identities`, never through a signature
 * the auth site produces on a request's behalf.
 */
class ImpersonatedSignInError extends Error {
  constructor(public readonly method: string) {
    super(`The "${method}" method cannot be used to sign a Decentraland sign-in payload`)
    this.name = 'ImpersonatedSignInError'
  }
}

/**
 * Thrown when a recovered request uses a signing/transaction method the auth site does not
 * support. The method allowlist (see {@link assertMethodIsAllowed}) deliberately excludes
 * dangerous legacy methods such as `eth_sign`, which signs a raw digest with no EIP-191 prefix
 * and could therefore be used to blind-sign a transaction hash or a pre-computed sign-in payload.
 */
class UnsupportedMethodError extends Error {
  constructor(public readonly method: string) {
    super(`The "${method}" method is not supported`)
    this.name = 'UnsupportedMethodError'
  }
}

/**
 * Thrown when a signature request's params are not in the canonical EIP-1193 shape for the method,
 * or when a MetaTransaction payload is not shaped the way a Decentraland contract signs it. The
 * review and the wallet read params by position, and EIP-712 signs only the fields the struct
 * declares, so any other shape could show one payload and sign another. `reason` says which rule
 * was broken; it is safe to display.
 */
class MalformedSignatureRequestError extends Error {
  constructor(
    public readonly method: string,
    public readonly reason?: string
  ) {
    super(`The "${method}" request parameters are malformed${reason ? `: ${reason}` : ''}`)
    this.name = 'MalformedSignatureRequestError'
  }
}

/**
 * Thrown when an eth_sendTransaction request's params are not a single transaction object the
 * review can read and the wallet would execute as shown: calldata outside `data`, a `to` that is
 * not an address, `data` that is not hex-encoded bytes or is too large to review, or a `value`
 * that is not a quantity. `reason` says which rule was broken; it is safe to display.
 */
class MalformedTransactionRequestError extends Error {
  constructor(
    public readonly method: string,
    public readonly reason: string
  ) {
    super(`The "${method}" transaction parameters are malformed: ${reason}`)
    this.name = 'MalformedTransactionRequestError'
  }
}

/**
 * Thrown when classifying an eth_sendTransaction needs to know whether its target is a Decentraland
 * wearable collection and the collection factories could not be asked (RPC failure or timeout). The
 * page shows a retryable error instead of a review: reading "unavailable" as "not Decentraland"
 * would send Polygon calldata as a plain transaction on whatever chain the wallet is on. The
 * request is left unanswered so a retry can review it.
 */
class ContractLookupUnavailableError extends Error {
  readonly skipReporting = true
  constructor(public readonly address: string) {
    super(`Could not verify whether ${address} is a Decentraland contract`)
    this.name = 'ContractLookupUnavailableError'
  }
}

/**
 * Messages the auth server's signed-fetch check (`@dcl/crypto-middleware`) answers with when a
 * request's timestamp falls outside its 60s window: more than 60s in its past, or more than 60s in
 * its future. The timestamp is the device's `Date.now()`, so either one means the device clock is
 * off, not that the request is wrong.
 */
const SIGNATURE_CLOCK_SKEW_MESSAGES = ['Expired signature:', 'Signature timestamp is too far in the future:']

const isSignatureClockSkewMessage = (message: unknown): boolean =>
  typeof message === 'string' && SIGNATURE_CLOCK_SKEW_MESSAGES.some(prefix => message.startsWith(prefix))

/**
 * Thrown when the auth server rejects a signed request because its timestamp, the device clock, is
 * too far from the server's (see {@link isSignatureClockSkewMessage}). Every signed request fails the
 * same way until the user fixes their clock, so it is shown as a clock problem. handleError keeps it
 * out of Sentry, since it is the device's condition and not a fault of ours, but still logs and
 * tracks it with each caller's own context.
 */
class ClockOutOfSyncError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ClockOutOfSyncError'
  }
}

export {
  ClockOutOfSyncError,
  isSignatureClockSkewMessage,
  ContractLookupUnavailableError,
  DifferentSenderError,
  ExpiredRequestError,
  RequestNotFoundError,
  RequestFulfilledError,
  ImpersonatedSignInError,
  UnsupportedMethodError,
  MalformedSignatureRequestError,
  MalformedTransactionRequestError
}
