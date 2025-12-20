import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  // Display preferences
  displayMode: 'grid' | 'spelling';
  showAnimations: boolean;

  // Settings panel state
  isSettingsOpen: boolean;

  // Actions
  setDisplayMode: (mode: 'grid' | 'spelling') => void;
  setShowAnimations: (show: boolean) => void;
  openSettings: () => void;
  closeSettings: () => void;
  toggleSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      displayMode: 'grid',
      showAnimations: true,
      isSettingsOpen: false,

      setDisplayMode: (mode) => set({ displayMode: mode }),
      setShowAnimations: (show) => set({ showAnimations: show }),
      openSettings: () => set({ isSettingsOpen: true }),
      closeSettings: () => set({ isSettingsOpen: false }),
      toggleSettings: () => set((state) => ({ isSettingsOpen: !state.isSettingsOpen })),
    }),
    {
      name: 'app-settings',
      partialize: (state) => ({
        displayMode: state.displayMode,
        showAnimations: state.showAnimations,
      }),
    }
  )
);
