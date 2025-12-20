'use client';

import { useDeviceStore } from '@/stores/deviceStore';
import CategoryPillSelector from './CategoryPillSelector';
import MusicCardSelector from './MusicCardSelector';
import PlayfulVolumeSlider from './PlayfulVolumeSlider';

interface JigsawControlsProps {
  deviceId: string;
  disabled?: boolean;
}

export default function JigsawControls({
  deviceId,
  disabled = false,
}: JigsawControlsProps) {
  const device = useDeviceStore((state) => state.devices[deviceId]);
  const { updateDeviceCategory } = useDeviceStore();

  if (!device) return null;

  const handleCategoryChange = (category: string) => {
    updateDeviceCategory(deviceId, category);
  };

  const handleMusicChange = (music: string) => {
    // Music is updated in MusicCardSelector component
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-white/60 backdrop-blur-sm rounded-b-2xl">
      {/* Category Section */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm font-bold text-gray-700">
          <span className="text-lg">📁</span>
          Sound Category
        </label>
        <CategoryPillSelector
          deviceId={deviceId}
          value={device.category}
          disabled={disabled}
          onChange={handleCategoryChange}
        />
      </div>

      {/* Music Section */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm font-bold text-gray-700">
          <span className="text-lg">🎵</span>
          Sound Track
        </label>
        <MusicCardSelector
          deviceId={deviceId}
          category={device.category}
          value={device.music}
          disabled={disabled}
          onChange={handleMusicChange}
        />
      </div>

      {/* Volume Section */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm font-bold text-gray-700">
          <span className="text-lg">🔊</span>
          Volume Level
        </label>
        <PlayfulVolumeSlider
          deviceId={deviceId}
          value={device.volume}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
