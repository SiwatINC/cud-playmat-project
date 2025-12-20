'use client';

import { useCallback } from 'react';
import { backendVolumeToUi, uiVolumeToBackend, debounce } from '@/lib/utils';
import { sendChangeVol } from '@/lib/api';
import { useDeviceStore } from '@/stores/deviceStore';
import { useShadowStore } from '@/stores/shadowStore';
import { toShadowData } from '@/lib/api';

interface VolumeSliderProps {
  deviceId: string;
  value: number; // 0-100 (backend scale)
  disabled?: boolean;
}

export default function VolumeSlider({
  deviceId,
  value,
  disabled = false,
}: VolumeSliderProps) {
  const { updateDeviceVolume, getDeviceByDeviceId } = useDeviceStore();
  const { updateDeviceShadow } = useShadowStore();

  // Debounced volume change to avoid excessive API calls
  const debouncedVolumeChange = useCallback(
    debounce(async (deviceId: string, volume: number) => {
      try {
        // Send volume command to device
        await sendChangeVol(deviceId, volume);

        // Update shadow data
        const device = getDeviceByDeviceId(deviceId);
        if (device) {
          const shadowData = toShadowData(device.category, device.music, volume);
          updateDeviceShadow(deviceId, shadowData);
        }
      } catch (error) {
        console.error('Failed to change volume:', error);
      }
    }, 500),
    [getDeviceByDeviceId, updateDeviceShadow]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uiValue = parseInt(e.target.value);
    const backendValue = uiVolumeToBackend(uiValue);

    // Update local store immediately for responsiveness
    updateDeviceVolume(deviceId, backendValue);

    // Debounced API call
    debouncedVolumeChange(deviceId, backendValue);
  };

  const uiValue = backendVolumeToUi(value);

  return (
    <div className="flex items-center gap-4">
      <input
        type="range"
        min="0"
        max="10"
        value={uiValue}
        onChange={handleChange}
        disabled={disabled}
        className="flex-1 h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      />
      <span className="text-sm font-medium text-gray-700 w-8 text-right">
        {uiValue}
      </span>
    </div>
  );
}
