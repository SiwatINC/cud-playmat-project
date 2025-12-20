'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useMQTTStore } from '@/stores/mqttStore';
import { useDeviceStore } from '@/stores/deviceStore';
import {
  createMQTTClient,
  subscribeToStatusTopics,
  parseDeviceIdFromTopic,
  parseEventTypeFromTopic,
} from '@/lib/mqtt';
import { getMqttConfig } from '@/constants/config';
import { DeviceStatus } from '@/types/device';

export const useMQTT = () => {
  const { client, connected, setClient, setConnected, setReconnecting } =
    useMQTTStore();
  const { updateDeviceStatus } = useDeviceStore();
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  // Handle incoming MQTT messages
  const handleMessage = useCallback(
    (message: any) => {
      const topic = message.destinationName;
      const payload = message.payloadString;

      const deviceId = parseDeviceIdFromTopic(topic);
      const eventType = parseEventTypeFromTopic(topic);

      if (!deviceId || !eventType) {
        console.warn('Invalid topic format:', topic);
        return;
      }

      console.log(`MQTT message: ${topic} = ${payload}`);

      // Update device status based on event type
      switch (eventType) {
        case 'feedBackState':
          // 0 = downloading, 1 = success, 2 = failed
          const status: DeviceStatus =
            payload === '0'
              ? 'DOWNLOADING'
              : payload === '1'
              ? 'ACTIVE'
              : 'DOWNLOAD FAILED';
          updateDeviceStatus(deviceId, status);
          break;

        case 'musicStart':
          updateDeviceStatus(deviceId, 'PLAYING');
          break;

        case 'musicEnd':
          updateDeviceStatus(deviceId, 'ACTIVE');
          break;

        case 'deviceStart':
          updateDeviceStatus(deviceId, 'ACTIVE');
          console.log(`Device ${deviceId} is online`);
          break;

        case 'gotPush':
          // Button press event (payload: 1 = pressed, 0 = released)
          console.log(`Button ${payload === '1' ? 'pressed' : 'released'} on ${deviceId}`);
          break;

        case 'showFiles':
          // File listing response
          console.log(`Files on ${deviceId}: ${payload}`);
          break;

        default:
          console.log(`Unhandled event type: ${eventType}`);
      }
    },
    [updateDeviceStatus]
  );

  // Reconnection logic
  const reconnect = useCallback(() => {
    if (reconnectAttempts.current >= maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      setReconnecting(false);
      return;
    }

    reconnectAttempts.current += 1;
    setReconnecting(true);

    const delay = Math.min(1000 * reconnectAttempts.current, 30000);
    console.log(
      `Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})...`
    );

    setTimeout(async () => {
      try {
        const mqttClient = await createMQTTClient();

        mqttClient.onMessageArrived = handleMessage;
        mqttClient.onConnectionLost = (responseObject: any) => {
          console.error('MQTT connection lost:', responseObject.errorMessage);
          setConnected(false);
          reconnect();
        };

        const config = getMqttConfig();
        mqttClient.connect({
          onSuccess: () => {
            console.log('MQTT reconnected successfully');
            setConnected(true);
            setReconnecting(false);
            reconnectAttempts.current = 0;
            setClient(mqttClient);
            subscribeToStatusTopics(mqttClient);
          },
          onFailure: (error: any) => {
            console.error('MQTT reconnection failed:', error.errorMessage);
            reconnect();
          },
          useSSL: config.useSSL,
        });
      } catch (error) {
        console.error('Error creating MQTT client:', error);
        reconnect();
      }
    }, delay);
  }, [handleMessage, setClient, setConnected, setReconnecting]);

  // Initialize MQTT connection
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let mqttClient: any;

    const initMQTT = async () => {
      try {
        mqttClient = await createMQTTClient();

        // Set up message handler
        mqttClient.onMessageArrived = handleMessage;

        // Set up connection lost handler
        mqttClient.onConnectionLost = (responseObject: any) => {
          if (responseObject.errorCode !== 0) {
            console.error('MQTT connection lost:', responseObject.errorMessage);
            setConnected(false);
            reconnect();
          }
        };

        // Connect to broker
        const config = getMqttConfig();
        mqttClient.connect({
          onSuccess: () => {
            console.log('MQTT connected successfully');
            setConnected(true);
            setClient(mqttClient);
            reconnectAttempts.current = 0;

            // Subscribe to all status topics
            subscribeToStatusTopics(mqttClient);
          },
          onFailure: (error: any) => {
            console.error('MQTT connection failed:', error.errorMessage);
            reconnect();
          },
          useSSL: config.useSSL,
        });
      } catch (error) {
        console.error('Error initializing MQTT:', error);
      }
    };

    initMQTT();

    // Cleanup on unmount
    return () => {
      if (mqttClient && mqttClient.isConnected()) {
        console.log('Disconnecting MQTT client...');
        mqttClient.disconnect();
      }
    };
  }, [handleMessage, reconnect, setClient, setConnected]);

  return {
    connected,
    reconnecting: useMQTTStore().reconnecting,
  };
};
