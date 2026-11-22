import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      darkMode: false,

      setUser: (user) => set({ user }),
      setProfile: (profile) => set({ profile }),

      logout: () => set({ user: null, profile: null }),

      toggleDarkMode: () => {
        const next = !get().darkMode
        set({ darkMode: next })
        if (next) {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      },

      initDarkMode: () => {
        const { darkMode } = get()
        if (darkMode) {
          document.documentElement.classList.add('dark')
        }
      },
    }),
    {
      name: 'ipas-auth',
      partialize: (state) => ({ darkMode: state.darkMode }),
    }
  )
)
