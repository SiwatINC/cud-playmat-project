'use client';

import { useEffect } from 'react';
import { useDeviceStore } from '@/stores/deviceStore';
import JigsawCard from './JigsawCard';
import { cn } from '@/lib/utils';

export default function DeviceGrid() {
  const { devices, initializeDevices } = useDeviceStore();

  useEffect(() => {
    if (Object.keys(devices).length === 0) {
      initializeDevices();
    }
  }, [devices, initializeDevices]);

  const deviceArray = Object.values(devices);

  if (deviceArray.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        {/* Fun loading animation */}
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 animate-pulse" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl animate-bounce">🧩</span>
          </div>
        </div>
        <p className="mt-6 text-gray-600 font-semibold text-lg">
          Loading puzzle boards...
        </p>
        <div className="mt-4 flex gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full bg-indigo-400 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      'grid gap-6 sm:gap-8',
      'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
    )}>
      {deviceArray.map((device, index) => (
        <div
          key={device.deviceId}
          className="animate-fade-in-up"
          style={{
            animationDelay: `${index * 0.1}s`,
            animationFillMode: 'backwards',
          }}
        >
          <JigsawCard device={device} />
        </div>
      ))}
    </div>
  );
}
