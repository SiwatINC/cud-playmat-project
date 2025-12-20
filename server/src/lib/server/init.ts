import { mqttService } from "./services/mqtt";
import { deviceTracker } from "./services/deviceTracker";
import { shadowStore } from "./services/shadowStore";

let initialized = false;

export async function initializeServices() {
  if (initialized) return;

  console.log("[Server] Initializing backend services...");

  // Load shadow data
  await shadowStore.load();

  // Connect to MQTT
  try {
    await mqttService.connect();
  } catch (err) {
    console.error("[Server] Failed to connect to MQTT:", err);
    // Don't throw - allow server to start, MQTT will retry
  }

  // Start device tracker
  await deviceTracker.start();

  initialized = true;
  console.log("[Server] Backend services initialized");
}

// Auto-initialize on module load (runs once per Node process)
initializeServices().catch(console.error);
