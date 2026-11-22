import { create } from 'zustand'

// Mock attendance data store (frontend only)
export const useAttendanceStore = create((set, get) => ({
  attendances: [],
  todayAttendance: null,

  addAttendance: (record) => {
    set((state) => ({
      attendances: [record, ...state.attendances],
      todayAttendance: record,
    }))
  },

  updateAttendance: (id, updates) => {
    set((state) => ({
      attendances: state.attendances.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      ),
      todayAttendance:
        state.todayAttendance?.id === id
          ? { ...state.todayAttendance, ...updates }
          : state.todayAttendance,
    }))
  },

  setAttendances: (attendances) => set({ attendances }),
  setTodayAttendance: (record) => set({ todayAttendance: record }),

  getTodayRecord: (userId) => {
    const today = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })
    return get().attendances.find(
      (a) => a.user_id === userId &&
        new Date(a.date).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) === today
    )
  },
}))
