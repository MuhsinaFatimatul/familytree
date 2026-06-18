import { create } from 'zustand'

type Theme = 'dark' | 'light'

interface UIState {
  drawerId: number | null
  openDrawer: (id: number) => void
  closeDrawer: () => void
  theme: Theme
  toggleTheme: () => void
}

const saved = (typeof localStorage !== 'undefined' ? localStorage.getItem('fr-theme') : null) as Theme | null

export const useUIStore = create<UIState>((set) => ({
  drawerId: null,
  openDrawer: (id) => set({ drawerId: id }),
  closeDrawer: () => set({ drawerId: null }),
  theme: saved || 'dark',
  toggleTheme: () => set((s) => {
    const next = s.theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('fr-theme', next)
    document.documentElement.setAttribute('data-theme', next)
    return { theme: next }
  }),
}))

// Apply saved theme on load
if (saved) {
  document.documentElement.setAttribute('data-theme', saved)
}
