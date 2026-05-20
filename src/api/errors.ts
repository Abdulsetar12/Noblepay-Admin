import type { ApiEnvelope } from './types'

/** Thrown when the API responds with failure or parsing fails unexpectedly. */
export class ApiRequestError extends Error {
  readonly statusCode: number
  readonly envelope?: ApiEnvelope<unknown>

  constructor(
    message: string,
    options: {
      statusCode: number
      envelope?: ApiEnvelope<unknown>
    },
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.statusCode = options.statusCode
    this.envelope = options.envelope
  }
}

export function messageFromStatusCode(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return 'The request could not be processed.'
    case 401:
      return 'Unauthorized. Sign in again to continue.'
    case 403:
      return 'Admin access required.'
    case 404:
      return 'The requested resource was not found.'
    case 413:
      return 'Payload too large.'
    case 422:
      return 'Validation failed. Check your input.'
    case 429:
      return 'Too many requests. Try again shortly.'
    case 502:
    case 503:
    case 504:
      return 'The server is unavailable. Try again later.'
    default:
      if (statusCode >= 500) return 'Something went wrong on the server.'
      return 'Request failed.'
  }
}
