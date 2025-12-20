import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BoardConfig, DeviceStatus } from '@/types/device';
import { initialBoards } from '@/constants/sheetList';

interface DeviceState {
  devices: Record<string, BoardConfig>;
  stepPressedDeviceId: string | null;

  // Actions
  initializeDevices: () => void;
  updateDeviceStatus: (deviceId: string, status: DeviceStatus) => void;
  updateDeviceMusic: (deviceId: string, music: string) => void;
  updateDeviceCategory: (deviceId: string, category: string) => void;
  updateDeviceVolume: (deviceId: string, volume: number) => void;
  setDevices: (devices: Record<string, BoardConfig>) => void;
  getDeviceByDeviceId: (deviceId: string) => BoardConfig | undefined;
  setStepPressed: (deviceId: string | null) => void;
}

export const useDeviceStore = create<DeviceState>()(
  persist(
    (set, get) => ({
      devices: {},
      stepPressedDeviceId: null,

      initializeDevices: () => {
        const devices: Record<string, BoardConfig> = {};
        Object.entries(initialBoards).forEach(([name, config]) => {
          devices[config.deviceId] = {
            ...config,
            status: 'CLOSED', // Default to offline
          };
        });
        set({ devices });
      },

      updateDeviceStatus: (deviceId, status) =>
        set((state) => ({
          devices: {
            ...state.devices,
            [deviceId]: {
              ...state.devices[deviceId],
              status,
            },
          },
        })),

      updateDeviceMusic: (deviceId, music) =>
        set((state) => ({
          devices: {
            ...state.devices,
            [deviceId]: {
              ...state.devices[deviceId],
              music,
            },
          },
        })),

      updateDeviceCategory: (deviceId, category) =>
        set((state) => ({
          devices: {
            ...state.devices,
            [deviceId]: {
              ...state.devices[deviceId],
              category,
            },
          },
        })),

      updateDeviceVolume: (deviceId, volume) =>
        set((state) => ({
          devices: {
            ...state.devices,
            [deviceId]: {
              ...state.devices[deviceId],
              volume,
            },
          },
        })),

      setDevices: (devices) => set({ devices }),

      getDeviceByDeviceId: (deviceId) => get().devices[deviceId],

      setStepPressed: (deviceId) => set({ stepPressedDeviceId: deviceId }),
    }),
    {
      name: 'device-storage',
    }
  )
);
