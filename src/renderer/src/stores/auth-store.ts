import { create } from 'zustand'
import type { AuthSession } from '@shared/domain/auth'
import type { Permission } from '@shared/domain/permissions'
import { roleHasPermission } from '@shared/domain/permissions'
import { api, unwrap } from '../services/client'

interface AuthState {
  session: AuthSession | null
  loading: boolean
  setSession: (session: AuthSession | null) => void
  refresh: () => Promise<void>
  signOut: () => Promise<void>
  can: (permission: Permission) => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  loading: true,
  setSession: (session) => set({ session, loading: false }),
  refresh: async () => {
    try {
      const session = await unwrap(api().auth.getSession())
      set({ session, loading: false })
    } catch {
      set({ session: null, loading: false })
    }
  },
  signOut: async () => {
    await api().auth.signOut()
    set({ session: null })
  },
  can: (permission) => {
    const role = get().session?.user.role
    return role ? roleHasPermission(role, permission) : false
  }
}))
