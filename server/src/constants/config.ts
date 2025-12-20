import { MQTTConfig } from '@/types/mqtt';

// MQTT Configuration getter - evaluates at runtime for flexibility
export const getMqttConfig = (): MQTTConfig => {
  const isClient = typeof window !== 'undefined';

  // Determine port based on protocol
  const getPort = (): number => {
    if (process.env.NEXT_PUBLIC_MQTT_PORT) {
      return parseInt(process.env.NEXT_PUBLIC_MQTT_PORT);
    }
    if (!isClient) return 8083;

    // If explicit port in URL, use it; otherwise use protocol default
    if (window.location.port) {
      return parseInt(window.location.port);
    }
    return window.location.protocol === 'https:' ? 443 : 80;
  };

  return {
    // Use current page's host if env var is not set (works through reverse proxy)
    host: process.env.NEXT_PUBLIC_MQTT_HOST || (isClient ? window.location.hostname : 'localhost'),
    // Match the page's port for reverse proxy compatibility
    port: getPort(),
    path: process.env.NEXT_PUBLIC_MQTT_PATH || '/mqtt',
    useSSL: process.env.NEXT_PUBLIC_MQTT_USE_SSL === 'true' || (isClient && window.location.protocol === 'https:'),
  };
};

// Legacy export for backward compatibility
export const mqttConfig = getMqttConfig();

// API Configuration
export const apiConfig = {
  baseUrl: '/api/v1', // Use relative URL since API is now in Next.js
};

// Topic prefixes
export const topics = {
  cmdPrefix: 'playmat/cmd',
  statusPrefix: 'playmat/status',
};

// MP3 base URL (for future S3 migration)
export const mp3BaseUrl = process.env.NEXT_PUBLIC_MP3_BASE_URL || '';
