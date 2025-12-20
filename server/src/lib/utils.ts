import { DeviceStatus } from '@/types/device';
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Tailwind CSS class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Map device status to color
export const getStatusColor = (status: DeviceStatus): string => {
  const colorMap: Record<DeviceStatus, string> = {
    'CLOSED': '#000000',          // Black (offline)
    'ACTIVE': '#006400',          // Dark green (online, idle)
    'DOWNLOADING': '#FF8C00',     // Dark orange (fetching file)
    'DOWNLOAD FAILED': '#8B0000', // Dark red (error)
    'PLAYING': '#FF1493',         // Hot pink (playing audio)
    'STATUS': '#808080',          // Gray (unknown)
  };

  return colorMap[status] || colorMap['STATUS'];
};

// Map device status to Tailwind color classes
export const getStatusColorClass = (status: DeviceStatus): string => {
  const classMap: Record<DeviceStatus, string> = {
    'CLOSED': 'bg-black text-white',
    'ACTIVE': 'bg-green-700 text-white',
    'DOWNLOADING': 'bg-orange-600 text-white',
    'DOWNLOAD FAILED': 'bg-red-800 text-white',
    'PLAYING': 'bg-pink-600 text-white',
    'STATUS': 'bg-gray-500 text-white',
  };

  return classMap[status] || classMap['STATUS'];
};

// Convert volume from UI scale (0-10) to backend scale (0-100)
export const uiVolumeToBackend = (uiVolume: number): number => {
  return Math.round(uiVolume * 10);
};

// Convert volume from backend scale (0-100) to UI scale (0-10)
export const backendVolumeToUi = (backendVolume: number): number => {
  return Math.round(backendVolume / 10);
};

// Debounce function for volume slider
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};
