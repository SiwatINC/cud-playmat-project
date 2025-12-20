'use client';

import { useState } from 'react';
import { BoardConfig } from '@/types/device';
import Image from 'next/image';
import StatusBadge from './StatusBadge';
import DeviceControls from './DeviceControls';

interface DeviceCardProps {
  device: BoardConfig;
}

export default function DeviceCard({ device }: DeviceCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  const isOffline = device.status === 'CLOSED';

  return (
    <div className="rounded-lg overflow-hidden shadow-lg">
      {/* Header (clickable to toggle) */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:opacity-90 transition-opacity"
        style={{ backgroundColor: device.color }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-4">
          <Image
            src={device.logoPath}
            alt={device.name}
            width={40}
            height={40}
            className="rounded"
          />
          <h3 className="text-xl font-semibold text-white">
            {device.name}
          </h3>
        </div>
        <StatusBadge status={device.status} />
      </div>

      {/* Controls (accordion content) */}
      <div
        className={`
          transition-all duration-300 overflow-hidden
          ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}
        `}
        style={{
          backgroundColor: `${device.color}33`, // 20% opacity
        }}
      >
        <DeviceControls deviceId={device.deviceId} disabled={isOffline} />
      </div>
    </div>
  );
}
