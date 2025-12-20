import mqtt, { MqttClient } from "mqtt";
import { config } from "../config";

type MessageCallback = (topic: string, payload: string) => void;

class MqttService {
  private client: MqttClient | null = null;
  private messageCallbacks: MessageCallback[] = [];
  private connected = false;
  private initPromise: Promise<void> | null = null;

  async ensureConnected(): Promise<void> {
    if (this.connected) return;

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this.connect();
    return this.initPromise;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = `mqtt://${config.mqtt.host}:${config.mqtt.port}`;
      console.log(`[MQTT] Connecting to broker at ${url}...`);

      this.client = mqtt.connect(url, {
        clientId: config.mqtt.clientId,
        clean: true,
        reconnectPeriod: 5000,
      });

      this.client.on("connect", () => {
        console.log("[MQTT] Connected to broker");
        this.connected = true;
        resolve();
      });

      this.client.on("error", (err) => {
        console.error("[MQTT] Error:", err);
        if (!this.connected) {
          reject(err);
        }
      });

      this.client.on("message", (topic, payload) => {
        const message = payload.toString();
        this.messageCallbacks.forEach((cb) => cb(topic, message));
      });

      this.client.on("reconnect", () => {
        console.log("[MQTT] Reconnecting to broker...");
      });

      this.client.on("close", () => {
        console.log("[MQTT] Connection closed");
        this.connected = false;
      });
    });
  }

  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (this.client) {
        this.client.end(false, {}, () => {
          this.connected = false;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  async publish(topic: string, payload: string): Promise<boolean> {
    await this.ensureConnected();

    return new Promise((resolve) => {
      if (!this.client || !this.connected) {
        console.error("[MQTT] Client not connected");
        resolve(false);
        return;
      }

      this.client.publish(topic, payload, { qos: 1 }, (err) => {
        if (err) {
          console.error("[MQTT] Failed to publish:", err);
          resolve(false);
        } else {
          console.log(`[MQTT] Published to ${topic}: ${payload}`);
          resolve(true);
        }
      });
    });
  }

  async subscribe(topic: string): Promise<boolean> {
    await this.ensureConnected();

    return new Promise((resolve) => {
      if (!this.client || !this.connected) {
        console.error("[MQTT] Client not connected");
        resolve(false);
        return;
      }

      this.client.subscribe(topic, { qos: 1 }, (err) => {
        if (err) {
          console.error("[MQTT] Failed to subscribe:", err);
          resolve(false);
        } else {
          console.log(`[MQTT] Subscribed to ${topic}`);
          resolve(true);
        }
      });
    });
  }

  onMessage(callback: MessageCallback): void {
    this.messageCallbacks.push(callback);
  }

  isConnected(): boolean {
    return this.connected;
  }
}

export const mqttService = new MqttService();
