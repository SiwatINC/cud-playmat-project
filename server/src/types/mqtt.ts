export interface MQTTConfig {
  host: string;
  port: number;
  path: string;
  useSSL: boolean;
}

export interface MQTTMessage {
  topic: string;
  payload: string;
  timestamp: number;
}

export type MQTTEventType =
  | 'feedBackState'   // Download progress (0=start, 1=finish, 2=fail)
  | 'musicStart'      // Audio playback started
  | 'musicEnd'        // Audio playback finished
  | 'deviceStart'     // Device boot notification
  | 'gotPush'         // Button press events
  | 'showFiles';      // File listing responses

export interface MQTTStatusMessage {
  deviceId: string;
  eventType: MQTTEventType;
  payload: string;
}
