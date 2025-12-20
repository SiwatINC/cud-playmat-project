'use client';

import { useCallback } from 'react';
import { backendVolumeToUi, uiVolumeToBackend, debounce } from '@/lib/utils';
import { sendChangeVol } from '@/lib/api';
import { useDeviceStore } from '@/stores/deviceStore';
import { useShadowStore } from '@/stores/shadowStore';
import { toShadowData } from '@/lib/api';
import { cn } from '@/lib/utils';

interface PlayfulVolumeSliderProps {
  deviceId: string;
  value: number; // 0-100 (backend scale)
  disabled?: boolean;
}

const getVolumeEmoji = (level: number): string => {
  if (level === 0) return '🔇';
  if (level <= 3) return '🔈';
  if (level <= 6) return '🔉';
  return '🔊';
};

export default function PlayfulVolumeSlider({
  deviceId,
  value,
  disabled = false,
}: PlayfulVolumeSliderProps) {
  const { updateDeviceVolume, getDeviceByDeviceId } = useDeviceStore();
  const { updateDeviceShadow } = useShadowStore();

  const debouncedVolumeChange = useCallback(
    debounce(async (deviceId: string, volume: number) => {
      try {
        await sendChangeVol(deviceId, volume);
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
    updateDeviceVolume(deviceId, backendValue);
    debouncedVolumeChange(deviceId, backendValue);
  };

  const uiValue = backendVolumeToUi(value);
  const emoji = getVolumeEmoji(uiValue);

  return (
    <div className={cn(
      'flex items-center gap-3 p-3 rounded-xl bg-white/50',
      disabled && 'opacity-50'
    )}>
      {/* Volume emoji indicator */}
      <span className="text-xl shrink-0">
        {emoji}
      </span>

      {/* Slider container */}
      <div className="flex-1 flex items-center">
        <input
          type="range"
          min="0"
          max="10"
          value={uiValue}
          onChange={handleChange}
          disabled={disabled}
          className="w-full cursor-pointer disabled:cursor-not-allowed"
        />
      </div>

      {/* Numeric value badge */}
      <div className={cn(
        'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
        'bg-gradient-to-br from-indigo-500 to-purple-600',
        'text-white font-bold text-sm shadow-md'
      )}>
        {uiValue}
      </div>
    </div>
  );
}
