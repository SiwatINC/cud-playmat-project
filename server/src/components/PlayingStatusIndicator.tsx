'use client';

import { DeviceStatus } from '@/types/device';
import { cn } from '@/lib/utils';

interface PlayingStatusIndicatorProps {
  status: DeviceStatus;
  className?: string;
}

const statusConfig: Record<DeviceStatus, {
  icon: string;
  label: string;
  bgColor: string;
  textColor: string;
  animate?: boolean;
  spin?: boolean;
}> = {
  'CLOSED': {
    icon: '⏸',
    label: 'Offline',
    bgColor: 'bg-gray-500/80',
    textColor: 'text-white',
  },
  'ACTIVE': {
    icon: '✓',
    label: 'Ready',
    bgColor: 'bg-green-500/80',
    textColor: 'text-white',
  },
  'PLAYING': {
    icon: '♪',
    label: 'Playing',
    bgColor: 'bg-pink-500/80',
    textColor: 'text-white',
    animate: true,
  },
  'DOWNLOADING': {
    icon: '↓',
    label: 'Loading',
    bgColor: 'bg-orange-500/80',
    textColor: 'text-white',
    spin: true,
  },
  'DOWNLOAD FAILED': {
    icon: '!',
    label: 'Error',
    bgColor: 'bg-red-500/80',
    textColor: 'text-white',
  },
  'STATUS': {
    icon: '?',
    label: 'Unknown',
    bgColor: 'bg-gray-400/80',
    textColor: 'text-white',
  },
};

export default function PlayingStatusIndicator({
  status,
  className,
}: PlayingStatusIndicatorProps) {
  const config = statusConfig[status] || statusConfig['STATUS'];

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-sm',
        config.bgColor,
        config.textColor,
        config.animate && 'animate-pulse',
        className
      )}
    >
      <span
        className={cn(
          'text-base',
          config.spin && 'animate-spin'
        )}
      >
        {config.icon}
      </span>
      <span className="text-xs font-semibold whitespace-nowrap">
        {config.label}
      </span>
    </div>
  );
}
