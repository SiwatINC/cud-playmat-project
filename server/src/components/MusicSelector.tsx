'use client';

import { useCallback } from 'react';
import { musicList } from '@/constants/musicList';
import { MusicCategory } from '@/types/music';
import { sendDownload, sendSelectSlot, toShadowData } from '@/lib/api';
import { useDeviceStore } from '@/stores/deviceStore';
import { useShadowStore } from '@/stores/shadowStore';

interface MusicSelectorProps {
  deviceId: string;
  category: string;
  value: string;
  disabled?: boolean;
  onChange: (music: string) => void;
}

export default function MusicSelector({
  deviceId,
  category,
  value,
  disabled = false,
  onChange,
}: MusicSelectorProps) {
  const { updateDeviceMusic, getDeviceByDeviceId } = useDeviceStore();
  const { updateDeviceShadow } = useShadowStore();

  // Get device status for loading indicator
  const device = useDeviceStore((state) => state.devices[deviceId]);
  const isDownloading = device?.status === 'DOWNLOADING';
  const downloadFailed = device?.status === 'DOWNLOAD FAILED';

  // Get music tracks for the selected category
  const tracks = musicList[category as MusicCategory] || {};
  const trackNames = Object.keys(tracks);

  const handleChange = useCallback(
    async (musicName: string) => {
      try {
        // Update local store immediately
        updateDeviceMusic(deviceId, musicName);
        onChange(musicName);

        // Get the URL for the selected music
        const url = tracks[musicName];
        if (!url) {
          console.error('Music URL not found:', musicName);
          return;
        }

        // Download to slot 0 and select it
        await sendDownload(deviceId, 0, url);
        await sendSelectSlot(deviceId, 0);

        // Update shadow data
        const device = getDeviceByDeviceId(deviceId);
        if (device) {
          const shadowData = toShadowData(category, musicName, device.volume);
          updateDeviceShadow(deviceId, shadowData);
        }
      } catch (error) {
        console.error('Failed to download music:', error);
      }
    },
    [
      deviceId,
      category,
      tracks,
      updateDeviceMusic,
      updateDeviceShadow,
      getDeviceByDeviceId,
      onChange,
    ]
  );

  return (
    <div className="relative w-full">
      <select
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        disabled={disabled || isDownloading}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {trackNames.map((trackName) => (
          <option key={trackName} value={trackName}>
            {trackName}
          </option>
        ))}
      </select>

      {/* Loading indicator */}
      {isDownloading && (
        <div className="absolute right-10 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
          <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
          <span className="text-sm text-blue-600 font-medium">Downloading...</span>
        </div>
      )}

      {/* Error indicator */}
      {downloadFailed && (
        <div className="absolute right-10 top-1/2 -translate-y-1/2 pointer-events-none">
          <span className="text-sm text-red-600 font-medium">Failed</span>
        </div>
      )}
    </div>
  );
}
