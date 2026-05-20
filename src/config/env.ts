/**
 * Noble Pay Admin API origin (same host as documented auth endpoints).
 */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_AUTH_BASE_URL ?? ''
  const trimmed = String(raw).trim().replace(/\/+$/, '')
  if (!trimmed) {
    console.warn('[NoblePay Admin] Missing VITE_API_BASE_URL — using http://localhost:3000')
    return 'http://localhost:3000'
  }
  return trimmed
}

/** Join absolute media URL from API-relative paths such as `/kyc/3/front.jpg`. */
export function resolveMediaUrl(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return ''
  const p = pathOrUrl.trim()
  if (/^https?:\/\//i.test(p)) return p
  const base = getApiBaseUrl()
  return `${base}${p.startsWith('/') ? p : `/${p}`}`
}
