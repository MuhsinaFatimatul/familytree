import { create } from 'zustand'
import api from '@/lib/api'

interface AuthState {
  isAdmin: boolean
  setAdmin: (v: boolean) => void
  clearAdmin: () => void
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  isAdmin: false,
  setAdmin: (v) => set({ isAdmin: v }),
  clearAdmin: () => set({ isAdmin: false }),
  checkAuth: async () => {
    try {
      const { data } = await api.get('/auth/me')
      set({ isAdmin: data.authenticated && data.role === 'admin' })
    } catch {
      set({ isAdmin: false })
    }
  },
}))
