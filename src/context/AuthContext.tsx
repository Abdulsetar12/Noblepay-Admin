import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiRequestError } from '../api/errors'
import { postAdminLogin, type AdminLoginApiUser } from '../api/admin'
import type { AdminAuthUser } from '../types/admin'
import { clearAdminSession, getAccessToken, loadStoredAuthUser, persistSession } from '../session/adminSession'

/* Provider + hook pattern; Fast Refresh expects single export per file for HMR */
/* eslint-disable react-refresh/only-export-components */

export type { AdminAuthUser }

type AuthContextValue = {
  user: AdminAuthUser | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function toStoredAdminUser(payload: AdminLoginApiUser): AdminAuthUser {
  return {
    id: payload.id,
    full_name: payload.full_name,
    email: payload.email,
    user_type: payload.user_type,
  }
}

function loadSyncedUser(): AdminAuthUser | null {
  const u = loadStoredAuthUser()
  if (!u || !getAccessToken()) return null
  return u
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminAuthUser | null>(() => loadSyncedUser())

  const logout = useCallback(() => {
    clearAdminSession()
    setUser(null)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const trimmedEmail = email.trim()
    const trimmedPassword = password.trim()
    if (!trimmedEmail || !trimmedPassword) {
      throw new Error('Enter your email and password.')
    }
    try {
      const data = await postAdminLogin({ email: trimmedEmail, password })
      if (data.user.user_type !== 'admin') {
        throw new ApiRequestError('Admin access required.', {
          statusCode: 403,
        })
      }
      const minimal = toStoredAdminUser(data.user)
      persistSession(
        {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        },
        minimal,
      )
      setUser(minimal)
    } catch (e: unknown) {
      if (e instanceof ApiRequestError) {
        throw new Error(e.message)
      }
      throw e instanceof Error ? e : new Error('Unable to sign in.')
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      login,
      logout,
    }),
    [user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
