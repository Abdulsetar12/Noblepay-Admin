import type { AdminAuthUser } from '../types/admin'

const ACCESS = 'noblepay-admin-access-token'
const REFRESH = 'noblepay-admin-refresh-token'
const USER = 'noblepay-admin-user'

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS)
  } catch {
    return null
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH)
  } catch {
    return null
  }
}

export function loadStoredAuthUser(): AdminAuthUser | null {
  try {
    const raw = localStorage.getItem(USER)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AdminAuthUser
    if (parsed?.id != null && parsed?.email && parsed?.user_type) return parsed
  } catch {
    /* ignore */
  }
  return null
}

export function persistSession(tokens: { accessToken: string; refreshToken: string }, user: AdminAuthUser) {
  localStorage.setItem(ACCESS, tokens.accessToken)
  localStorage.setItem(REFRESH, tokens.refreshToken)
  localStorage.setItem(USER, JSON.stringify(user))
}

export function clearAdminSession(): void {
  localStorage.removeItem(ACCESS)
  localStorage.removeItem(REFRESH)
  localStorage.removeItem(USER)
}

export function hasPersistedCredentials(): boolean {
  return Boolean(getAccessToken() && loadStoredAuthUser())
}
