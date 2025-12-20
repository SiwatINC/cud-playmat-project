'use client';

import { useEffect } from 'react';
import { useDeviceStore } from '@/stores/deviceStore';
import DeviceCard from './DeviceCard';

export default function DeviceList() {
  const { devices, initializeDevices } = useDeviceStore();

  useEffect(() => {
    // Initialize devices on mount if not already initialized
    if (Object.keys(devices).length === 0) {
      initializeDevices();
    }
  }, [devices, initializeDevices]);

  const deviceArray = Object.values(devices);

  if (deviceArray.length === 0) {
    return (
      <div className="text-center text-gray-500 p-8">
        <p>Loading devices...</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {deviceArray.map((device) => (
        <DeviceCard key={device.deviceId} device={device} />
      ))}
    </div>
  );
}
