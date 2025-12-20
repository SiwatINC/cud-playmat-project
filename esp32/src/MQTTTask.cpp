#include "MQTTTask.h"
#include "MQTTQueues.h"
#include "MQTTHandler.h"
#include "config.h"

// Extract command from topic: playmat/cmd/{device}/{command}
static String extractCommand(const String& topic) {
    String prefix = String(TOPIC_CMD_PREFIX) + "/" + String(DEVICE_NAME) + "/";
    if (topic.startsWith(prefix)) {
        return topic.substring(prefix.length());
    }
    return "";
}

// MQTT callback - just queues commands, doesn't execute them
static void mqttCallback(const String& topic, const String& message) {
    Serial.print("MQTT received [");
    Serial.print(topic);
    Serial.print("] ");
    Serial.println(message);

    String command = extractCommand(topic);
    if (command.length() > 0) {
        if (!mqttQueueCommand(command.c_str(), message.c_str())) {
            Serial.println("Warning: Command queue full, dropping command");
        }
    }
}

void MQTTTask(void* parameter) {
    Serial.println("MQTTTask started");
    bool mqttInitialized = false;

    // Set the callback
    mqttHandler.setCallback(mqttCallback);

    while (1) {
        // Wait for WiFi to be ready
        if (!wifiReady) {
            vTaskDelay(100 / portTICK_PERIOD_MS);
            continue;
        }

        // Initialize MQTT once when WiFi is ready
        if (!mqttInitialized) {
            Serial.println("MQTTTask: WiFi ready, initializing MQTT...");
            mqttHandler.begin();
            mqttHandler.connect();
            mqttInitialized = true;
        }

        // Process outgoing publish queue
        MQTTPublishMessage msg;
        while (xQueueReceive(mqttPublishQueue, &msg, 0) == pdTRUE) {
            if (mqttHandler.connected()) {
                mqttHandler.publish(msg.topic, msg.payload);
            } else {
                Serial.println("MQTT not connected, message dropped");
            }
        }

        // Run MQTT loop (handles incoming messages and reconnection)
        mqttHandler.loop();

        // Fast loop - 10ms
        vTaskDelay(10 / portTICK_PERIOD_MS);
    }
}
