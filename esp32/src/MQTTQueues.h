#ifndef MQTT_QUEUES_H
#define MQTT_QUEUES_H

#include <Arduino.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include "config.h"

// Outgoing publish request
struct MQTTPublishMessage {
    char topic[64];
    char payload[256];
};

// Incoming command from broker
struct MQTTCommand {
    char command[32];
    char payload[256];
};

// Queue handles
extern QueueHandle_t mqttPublishQueue;
extern QueueHandle_t mqttCommandQueue;

// WiFi/MQTT ready flag (set by WifiTask when NTP sync complete)
extern volatile bool wifiReady;

// Download in progress flag (set by CommandTask during downloads)
extern volatile bool downloadInProgress;

// Current sound ID (persisted, published on connect and playback)
extern char currentSoundId[64];

// Save/load sound ID to/from preferences
void saveSoundId(const char* soundId);
void loadSoundId();

// Initialize the queues
void initMQTTQueues();

// Queue a message for publishing (non-blocking, thread-safe)
bool mqttQueuePublish(const char* topic, const char* payload);

// Queue a status message for publishing (builds topic automatically)
bool mqttQueueStatus(const char* eventType, const char* payload);

// Queue an incoming command for processing
bool mqttQueueCommand(const char* command, const char* payload);

#endif // MQTT_QUEUES_H
