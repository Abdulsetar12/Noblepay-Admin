import { getApiBaseUrl } from '../config/env'
import { ApiRequestError, messageFromStatusCode } from './errors'
import type { ApiEnvelope } from './types'
import { clearAdminSession, getAccessToken } from '../session/adminSession'

type RequestOptions = {
  /** When true (default), send Bearer token when available. Set false for login. */
  auth?: boolean
  signal?: AbortSignal
}

function buildUrl(path: string): string {
  const base = getApiBaseUrl()
  const p = path.startsWith('/') ? path : `/${path}`
  return `${base}${p}`
}

function redirectToLoginIfNeeded() {
  if (typeof window === 'undefined') return
  if (window.location.pathname.startsWith('/login')) return
  window.location.assign('/login')
}

function maybeForceLogout(auth: boolean, statusCode: number) {
  if (!auth || typeof window === 'undefined') return
  if (statusCode !== 401 && statusCode !== 403) return
  clearAdminSession()
  redirectToLoginIfNeeded()
}

/** Remove keys whose value is `undefined` before JSON stringify. */
function compactJsonBody(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined))
}

/**
 * Performs a typed request against the Noble Pay Admin API envelope.
 */
export async function apiRequestJson<T>(
  path: string,
  init: RequestInit & RequestOptions & { jsonBody?: unknown } = {},
): Promise<ApiEnvelope<T>> {
  const { auth = true, signal, jsonBody, ...fetchInit } = init
  const headers = new Headers(fetchInit.headers)
  if (!(jsonBody instanceof FormData) && jsonBody !== undefined && jsonBody !== null) {
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  }
  if (auth) {
    const token = getAccessToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path), {
      ...fetchInit,
      signal,
      headers,
      body:
        jsonBody === undefined || jsonBody === null
          ? fetchInit.body
          : typeof jsonBody === 'string'
            ? jsonBody
            : JSON.stringify(compactJsonBody(jsonBody as Record<string, unknown>)),
    })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Network error'
    throw new ApiRequestError(msg, { statusCode: 0 })
  }

  let text = ''
  try {
    text = await response.text()
  } catch {
    text = ''
  }

  let envelope: ApiEnvelope<T>
  try {
    envelope = (text ? JSON.parse(text) : {}) as ApiEnvelope<T>
  } catch {
    maybeForceLogout(auth, response.status)
    throw new ApiRequestError(`Invalid JSON response (${response.status})`, { statusCode: response.status })
  }

  const code =
    typeof envelope.statusCode === 'number' && !Number.isNaN(envelope.statusCode)
      ? envelope.statusCode
      : response.status

  const success = Boolean(envelope.success) && response.ok && code >= 200 && code < 400

  if (!success) {
    maybeForceLogout(auth, code)
    const msg =
      (typeof envelope.message === 'string' && envelope.message.trim()) ||
      response.statusText ||
      messageFromStatusCode(code || response.status || 500)
    throw new ApiRequestError(msg, { statusCode: code || response.status, envelope })
  }

  return envelope
}
