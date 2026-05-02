import { create } from 'zustand'

interface UiState {
  sidebarCollapsed: boolean
  commandPaletteOpen: boolean
  toggleSidebar(): void
  setSidebar(collapsed: boolean): void
  setCommandPalette(open: boolean): void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  commandPaletteOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebar: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setCommandPalette: (open) => set({ commandPaletteOpen: open }),
}))
