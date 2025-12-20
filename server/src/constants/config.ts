import { MQTTConfig } from '@/types/mqtt';

// MQTT Configuration from environment variables
export const mqttConfig: MQTTConfig = {
  host: process.env.NEXT_PUBLIC_MQTT_HOST || 'localhost',
  port: parseInt(process.env.NEXT_PUBLIC_MQTT_PORT || '8083'),
  path: process.env.NEXT_PUBLIC_MQTT_PATH || '/mqtt',
  useSSL: process.env.NEXT_PUBLIC_MQTT_USE_SSL === 'true',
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
