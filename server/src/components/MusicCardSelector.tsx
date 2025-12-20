'use client';

import { useCallback } from 'react';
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
  const { updateDeviceMusic, getDeviceByDeviceId } = useDeviceStore();
  const { updateDeviceShadow } = useShadowStore();
  const device = useDeviceStore((state) => state.devices[deviceId]);

  const isDownloading = device?.status === 'DOWNLOADING';
  const downloadFailed = device?.status === 'DOWNLOAD FAILED';

  const tracks = musicList[category as MusicCategory] || {};
  const trackNames = Object.keys(tracks);

  const handleSelect = useCallback(
    async (musicName: string) => {
      if (disabled || isDownloading) return;

      try {
        updateDeviceMusic(deviceId, musicName);
        onChange(musicName);

        const url = tracks[musicName];
        if (!url) {
          console.error('Music URL not found:', musicName);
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
      }
    },
    [
      deviceId,
      category,
      tracks,
      disabled,
      isDownloading,
      updateDeviceMusic,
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
