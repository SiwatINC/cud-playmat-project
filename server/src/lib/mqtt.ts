import { getMqttConfig, topics } from '@/constants/config';
import { MQTTEventType } from '@/types/mqtt';

// MQTT client factory (dynamic import required for client-side only)
export const createMQTTClient = async () => {
  if (typeof window === 'undefined') {
    throw new Error('MQTT client can only be created on the client side');
  }

  const Paho = await import('paho-mqtt');
  const clientId = `web_${Date.now()}`;
  const config = getMqttConfig(); // Get runtime config

  console.log('MQTT Config:', config); // Debug log

  return new Paho.Client(
    config.host,
    config.port,
    config.path,
    clientId
  );
};

// Subscribe to all status topics
export const subscribeToStatusTopics = (client: any) => {
  const statusTopics: MQTTEventType[] = [
    'feedBackState',
    'musicStart',
    'musicEnd',
    'deviceStart',
    'gotPush',
    'showFiles',
  ];

  statusTopics.forEach((eventType) => {
    const topic = `${topics.statusPrefix}/+/${eventType}`;
    client.subscribe(topic);
    console.log(`Subscribed to: ${topic}`);
  });
};

// Parse device ID from MQTT topic
// Topic format: playmat/status/{deviceId}/{eventType}
export const parseDeviceIdFromTopic = (topic: string): string | null => {
  const parts = topic.split('/');
  if (parts.length >= 3 && parts[0] === 'playmat' && parts[1] === 'status') {
    return parts[2];
  }
  return null;
};

// Parse event type from MQTT topic
export const parseEventTypeFromTopic = (topic: string): MQTTEventType | null => {
  const parts = topic.split('/');
  if (parts.length >= 4) {
    return parts[3] as MQTTEventType;
  }
  return null;
};

// Build command topic for publishing
export const buildCommandTopic = (deviceId: string, command: string): string => {
  return `${topics.cmdPrefix}/${deviceId}/${command}`;
};
