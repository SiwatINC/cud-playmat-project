import { config } from "../config";
import { mqttService } from "./mqtt";

interface DeviceInfo {
  lastSeen: number;
  online: boolean;
}

class DeviceTracker {
  private devices: Map<string, DeviceInfo> = new Map();

  async start(): Promise<void> {
    // Subscribe to all status topics
    const statusTopic = `${config.topics.statusPrefix}/+/#`;
    await mqttService.subscribe(statusTopic);

    // Handle incoming messages
    mqttService.onMessage((topic, payload) => {
      this.handleMessage(topic, payload);
    });

    // Start periodic check for offline devices
    setInterval(() => this.checkOfflineDevices(), 30000);

    console.log("[DeviceTracker] Started");
  }

  private handleMessage(topic: string, payload: string): void {
    // Topic format: playmat/status/{deviceId}/{eventType}
    const parts = topic.split("/");
    if (parts.length >= 3 && parts[0] === "playmat" && parts[1] === "status") {
      const deviceId = parts[2];
      this.updateDevice(deviceId);
    }
  }

  private updateDevice(deviceId: string): void {
    this.devices.set(deviceId, {
      lastSeen: Date.now(),
      online: true,
    });
  }

  private checkOfflineDevices(): void {
    const now = Date.now();
    for (const [deviceId, info] of this.devices) {
      if (now - info.lastSeen > config.deviceTimeout) {
        info.online = false;
      }
    }
  }

  isOnline(deviceId: string): boolean {
    const device = this.devices.get(deviceId);
    if (!device) return false;
    return device.online && Date.now() - device.lastSeen < config.deviceTimeout;
  }

  getStatus(deviceId: string): { online: boolean; lastSeen: number | null } {
    const device = this.devices.get(deviceId);
    if (!device) {
      return { online: false, lastSeen: null };
    }
    return {
      online: this.isOnline(deviceId),
      lastSeen: device.lastSeen,
    };
  }

  getAllStatuses(): Record<string, { online: boolean; lastSeen: number }> {
    const statuses: Record<string, { online: boolean; lastSeen: number }> = {};
    for (const [deviceId, info] of this.devices) {
      statuses[deviceId] = {
        online: this.isOnline(deviceId),
        lastSeen: info.lastSeen,
      };
    }
    return statuses;
  }
}

export const deviceTracker = new DeviceTracker();
