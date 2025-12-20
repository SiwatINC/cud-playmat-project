import { MQTTConfig } from '@/types/mqtt';

// MQTT Configuration - use runtime values for flexibility
export const mqttConfig: MQTTConfig = {
  // Use current page's host if env var is empty (works through nginx proxy)
  host: process.env.NEXT_PUBLIC_MQTT_HOST || (typeof window !== 'undefined' ? window.location.hostname : 'localhost'),
  // Use current page's port if env var is empty (works through nginx proxy)
  port: process.env.NEXT_PUBLIC_MQTT_PORT
    ? parseInt(process.env.NEXT_PUBLIC_MQTT_PORT)
    : (typeof window !== 'undefined' ? (window.location.port ? parseInt(window.location.port) : (window.location.protocol === 'https:' ? 443 : 80)) : 8083),
  path: process.env.NEXT_PUBLIC_MQTT_PATH || '/mqtt',
  useSSL: process.env.NEXT_PUBLIC_MQTT_USE_SSL === 'true' || (typeof window !== 'undefined' && window.location.protocol === 'https:'),
};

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
