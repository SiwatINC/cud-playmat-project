'use client';

import { useState } from 'react';
import { BoardConfig } from '@/types/device';
import { useDeviceStore } from '@/stores/deviceStore';
import Image from 'next/image';
import PlayingStatusIndicator from './PlayingStatusIndicator';
import SoundWaveVisualizer from './SoundWaveVisualizer';
import JigsawControls from './JigsawControls';
import { cn } from '@/lib/utils';

interface JigsawCardProps {
  device: BoardConfig;
}

export default function JigsawCard({ device }: JigsawCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const stepPressedDeviceId = useDeviceStore((state) => state.stepPressedDeviceId);

  const isOffline = device.status === 'CLOSED';
  const isPlaying = device.status === 'PLAYING';
  const isPressed = stepPressedDeviceId === device.deviceId;

  // Fallback for colorGradient if not available (for cached data compatibility)
  const cardGradient = device.colorGradient || `linear-gradient(135deg, ${device.color} 0%, ${device.color} 100%)`;

  return (
    <div
      className={cn(
        'jigsaw-card overflow-hidden shadow-playful',
        'bg-white/80 backdrop-blur-sm',
        isPlaying && 'is-playing shadow-playing',
        isPressed && 'is-pressed',
        isOffline && 'opacity-70'
      )}
    >
      {/* Card Header - Clickable */}
      <div
        className={cn(
          'relative p-4 sm:p-5 cursor-pointer',
          'transition-all duration-200',
          'hover:brightness-105'
        )}
        style={{ background: cardGradient }}
        onClick={() => setIsOpen(!isOpen)}
      >
        {/* Main content row */}
        <div className="flex items-center justify-between">
          {/* Left side - Logo and info */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Letter logo container */}
            <div className={cn(
              'w-14 h-14 sm:w-16 sm:h-16',
              'bg-white/25 rounded-2xl',
              'flex items-center justify-center',
              'shadow-lg backdrop-blur-sm',
              'transition-transform duration-200',
              isPlaying && 'animate-bounce-gentle'
            )}>
              <Image
                src={device.logoPath}
                alt={device.name}
                width={48}
                height={48}
                className="w-10 h-10 sm:w-12 sm:h-12 object-contain drop-shadow-md"
              />
            </div>

            {/* Board info */}
            <div className="flex flex-col">
              <h3 className="text-xl sm:text-2xl font-extrabold text-white drop-shadow-md">
                {device.name}
              </h3>
              <span className="text-white/80 text-xs sm:text-sm font-medium">
                {device.category}
              </span>
            </div>
          </div>

          {/* Right side - Status */}
          <PlayingStatusIndicator status={device.status} />
        </div>

        {/* Sound wave visualizer - shows when playing */}
        {isPlaying && (
          <div className="mt-4 flex justify-center">
            <SoundWaveVisualizer className="h-8" />
          </div>
        )}

        {/* Current track indicator */}
        <div className={cn(
          'mt-3 px-3 py-1.5 rounded-full inline-flex items-center gap-2',
          'bg-white/20 backdrop-blur-sm',
          'text-white text-xs sm:text-sm font-medium'
        )}>
          <span>♪</span>
          <span className="truncate max-w-[150px] sm:max-w-[200px]">
            {device.music}
          </span>
        </div>

        {/* Expand/collapse indicator */}
        <div className={cn(
          'absolute bottom-2 right-4',
          'text-white/60 text-lg',
          'transition-transform duration-300',
          isOpen && 'rotate-180'
        )}>
          ▼
        </div>
      </div>

      {/* Expandable Controls Section - using grid for dynamic height animation */}
      <div
        className={cn(
          'grid transition-all duration-300 ease-out',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <JigsawControls deviceId={device.deviceId} disabled={isOffline} />
        </div>
      </div>
    </div>
  );
}
