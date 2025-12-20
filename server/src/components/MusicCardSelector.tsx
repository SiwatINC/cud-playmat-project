'use client';

import { useCallback, useRef } from 'react';
import { musicList } from '@/constants/musicList';
import { MusicCategory } from '@/types/music';
import { sendDownload, sendSelectSlot, toShadowData } from '@/lib/api';
import { useDeviceStore } from '@/stores/deviceStore';
import { useShadowStore } from '@/stores/shadowStore';
import { cn } from '@/lib/utils';

interface MusicCardSelectorProps {
  deviceId: string;
  category: string;
  value: string;
  disabled?: boolean;
  onChange: (music: string) => void;
}

export default function MusicCardSelector({
  deviceId,
  category,
  value,
  disabled = false,
  onChange,
}: MusicCardSelectorProps) {
  const { updateDeviceMusic, getDeviceByDeviceId, updateDeviceStatus } = useDeviceStore();
  const { updateDeviceShadow } = useShadowStore();
  const device = useDeviceStore((state) => state.devices[deviceId]);
  const downloadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const isDownloading = device?.status === 'DOWNLOADING';
  const downloadFailed = device?.status === 'DOWNLOAD FAILED';

  const tracks = musicList[category as MusicCategory] || {};
  const trackNames = Object.keys(tracks);

  const handleSelect = useCallback(
    async (musicName: string) => {
      if (disabled || isDownloading) return;

      try {
        // Clear any existing timeout
        if (downloadTimeoutRef.current) {
          clearTimeout(downloadTimeoutRef.current);
          downloadTimeoutRef.current = null;
        }

        // Immediately set to DOWNLOADING state (don't wait for board)
        updateDeviceStatus(deviceId, 'DOWNLOADING');
        updateDeviceMusic(deviceId, musicName);
        onChange(musicName);

        // Set timeout to clear downloading state after 5 seconds if board doesn't respond
        downloadTimeoutRef.current = setTimeout(() => {
          const currentDevice = getDeviceByDeviceId(deviceId);
          // Only clear if still in DOWNLOADING state (board may have already updated via MQTT)
          if (currentDevice?.status === 'DOWNLOADING') {
            updateDeviceStatus(deviceId, 'ACTIVE');
          }
          downloadTimeoutRef.current = null;
        }, 5000);

        const url = tracks[musicName];
        if (!url) {
          console.error('Music URL not found:', musicName);
          updateDeviceStatus(deviceId, 'ACTIVE');
          return;
        }

        await sendDownload(deviceId, 0, url);
        await sendSelectSlot(deviceId, 0);

        const device = getDeviceByDeviceId(deviceId);
        if (device) {
          const shadowData = toShadowData(category, musicName, device.volume);
          updateDeviceShadow(deviceId, shadowData);
        }
      } catch (error) {
        console.error('Failed to download music:', error);
        updateDeviceStatus(deviceId, 'ACTIVE');
      }
    },
    [
      deviceId,
      category,
      tracks,
      disabled,
      isDownloading,
      updateDeviceMusic,
      updateDeviceStatus,
      updateDeviceShadow,
      getDeviceByDeviceId,
      onChange,
    ]
  );

  return (
    <div className="space-y-2">
      {/* Status indicator */}
      {(isDownloading || downloadFailed) && (
        <div className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium',
          isDownloading && 'bg-orange-100 text-orange-700',
          downloadFailed && 'bg-red-100 text-red-700'
        )}>
          {isDownloading && (
            <>
              <div className="animate-spin h-4 w-4 border-2 border-orange-500 border-t-transparent rounded-full" />
              <span>Downloading to board...</span>
            </>
          )}
          {downloadFailed && (
            <>
              <span>!</span>
              <span>Download failed. Try again.</span>
            </>
          )}
        </div>
      )}

      {/* Music track grid */}
      <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto scrollbar-hide p-1">
        {trackNames.map((trackName) => {
          const isSelected = trackName === value;

          return (
            <button
              key={trackName}
              type="button"
              onClick={() => handleSelect(trackName)}
              disabled={disabled || isDownloading}
              className={cn(
                'relative px-3 py-2 rounded-xl text-left',
                'transition-all duration-200 ease-out',
                'border-2 min-w-fit',
                isSelected
                  ? 'bg-indigo-100 border-indigo-400 text-indigo-800 shadow-md scale-[1.02]'
                  : 'bg-white/70 border-transparent hover:bg-white hover:border-indigo-200',
                'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',
                'hover:scale-[1.02] active:scale-[0.98]'
              )}
            >
              <div className="flex items-center gap-2">
                {isSelected && (
                  <span className="text-indigo-600 text-lg shrink-0">♪</span>
                )}
                <span className={cn(
                  'text-sm font-medium whitespace-nowrap',
                  isSelected ? 'text-indigo-800' : 'text-gray-700'
                )}>
                  {trackName}
                </span>
              </div>

              {/* Selection indicator */}
              {isSelected && (
                <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-indigo-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
