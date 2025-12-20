'use client';

import { useState } from 'react';
import { useDeviceStore } from '@/stores/deviceStore';
import CategorySelector from './CategorySelector';
import MusicSelector from './MusicSelector';
import VolumeSlider from './VolumeSlider';

interface DeviceControlsProps {
  deviceId: string;
  disabled?: boolean;
}

export default function DeviceControls({
  deviceId,
  disabled = false,
}: DeviceControlsProps) {
  const device = useDeviceStore((state) => state.devices[deviceId]);
  const { updateDeviceCategory } = useDeviceStore();

  if (!device) return null;

  const handleCategoryChange = (category: string) => {
    updateDeviceCategory(deviceId, category);
  };

  const handleMusicChange = (music: string) => {
    // Music is updated in MusicSelector component
  };

  return (
    <div className="p-4 space-y-4">
      <div className="grid grid-cols-[120px_1fr] gap-4 items-center">
        {/* Category Row */}
        <label className="text-sm font-medium text-gray-700">Category:</label>
        <CategorySelector
          deviceId={deviceId}
          value={device.category}
          disabled={disabled}
          onChange={handleCategoryChange}
        />

        {/* Music Row */}
        <label className="text-sm font-medium text-gray-700">Music:</label>
        <MusicSelector
          deviceId={deviceId}
          category={device.category}
          value={device.music}
          disabled={disabled}
          onChange={handleMusicChange}
        />

        {/* Volume Row */}
        <label className="text-sm font-medium text-gray-700">Volume:</label>
        <VolumeSlider
          deviceId={deviceId}
          value={device.volume}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
