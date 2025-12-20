import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ShadowData } from '@/types/device';

interface ShadowState {
  shadowData: Record<string, ShadowData>;
  lastSync: number;
  syncing: boolean;

  // Actions
  setShadowData: (data: Record<string, ShadowData>) => void;
  updateDeviceShadow: (deviceId: string, data: Partial<ShadowData>) => void;
  getShadowData: () => Record<string, ShadowData>;
  setLastSync: (timestamp: number) => void;
  setSyncing: (syncing: boolean) => void;
}

export const useShadowStore = create<ShadowState>()(
  persist(
    (set, get) => ({
      shadowData: {},
      lastSync: 0,
      syncing: false,

      setShadowData: (data) =>
        set({
          shadowData: data,
          lastSync: Date.now(),
        }),

      updateDeviceShadow: (deviceId, data) =>
        set((state) => ({
          shadowData: {
            ...state.shadowData,
            [deviceId]: {
              ...state.shadowData[deviceId],
              ...data,
            },
          },
        })),

      getShadowData: () => get().shadowData,

      setLastSync: (timestamp) => set({ lastSync: timestamp }),

      setSyncing: (syncing) => set({ syncing }),
    }),
    {
      name: 'shadow-storage',
    }
  )
);
