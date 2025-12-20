'use client';

import { useMQTTStore } from '@/stores/mqttStore';

export default function ConnectionStatus() {
  const { connected, reconnecting } = useMQTTStore();

  return (
    <div className="flex items-center justify-center gap-2 mb-6 p-4 bg-gray-100 rounded-lg">
      <div
        className={`w-3 h-3 rounded-full ${
          connected
            ? 'bg-green-500'
            : reconnecting
            ? 'bg-yellow-500 animate-pulse'
            : 'bg-red-500'
        }`}
      />
      <span className="text-sm font-medium text-gray-700">
        MQTT:{' '}
        {connected
          ? 'Connected'
          : reconnecting
          ? 'Reconnecting...'
          : 'Disconnected'}
      </span>
    </div>
  );
}
