#include "MQTTQueues.h"
#include <Preferences.h>

// Queue handles
QueueHandle_t mqttPublishQueue = NULL;
QueueHandle_t mqttCommandQueue = NULL;

// WiFi ready flag
volatile bool wifiReady = false;

// Download in progress flag
volatile bool downloadInProgress = false;

// Current sound ID
char currentSoundId[64] = "";

// Preferences for persistent storage
static Preferences soundPrefs;

void saveSoundId(const char* soundId) {
    strncpy(currentSoundId, soundId, sizeof(currentSoundId) - 1);
    currentSoundId[sizeof(currentSoundId) - 1] = '\0';

    soundPrefs.begin("sound", false);
    soundPrefs.putString("soundId", currentSoundId);
    soundPrefs.end();

    Serial.printf("Sound ID saved: %s\n", currentSoundId);
}

void loadSoundId() {
    soundPrefs.begin("sound", true);
    String id = soundPrefs.getString("soundId", "");
    soundPrefs.end();

    strncpy(currentSoundId, id.c_str(), sizeof(currentSoundId) - 1);
    currentSoundId[sizeof(currentSoundId) - 1] = '\0';

    Serial.printf("Sound ID loaded: %s\n", currentSoundId);
}

void initMQTTQueues() {
    // Create publish queue (outgoing messages)
    mqttPublishQueue = xQueueCreate(8, sizeof(MQTTPublishMessage));
    if (mqttPublishQueue == NULL) {
        Serial.println("Failed to create mqttPublishQueue!");
    }

    // Create command queue (incoming commands)
    mqttCommandQueue = xQueueCreate(8, sizeof(MQTTCommand));
    if (mqttCommandQueue == NULL) {
        Serial.println("Failed to create mqttCommandQueue!");
    }

    Serial.println("MQTT queues initialized");
}

bool mqttQueuePublish(const char* topic, const char* payload) {
    if (mqttPublishQueue == NULL) {
        return false;
    }

    MQTTPublishMessage msg;
    strncpy(msg.topic, topic, sizeof(msg.topic) - 1);
    msg.topic[sizeof(msg.topic) - 1] = '\0';
    strncpy(msg.payload, payload, sizeof(msg.payload) - 1);
    msg.payload[sizeof(msg.payload) - 1] = '\0';

    // Non-blocking send
    return xQueueSend(mqttPublishQueue, &msg, 0) == pdTRUE;
}

bool mqttQueueStatus(const char* eventType, const char* payload) {
    // Build status topic: playmat/status/{deviceName}/{eventType}
    char topic[64];
    snprintf(topic, sizeof(topic), "%s/%s/%s", TOPIC_STATUS_PREFIX, DEVICE_NAME, eventType);

    return mqttQueuePublish(topic, payload);
}

bool mqttQueueCommand(const char* command, const char* payload) {
    if (mqttCommandQueue == NULL) {
        return false;
    }

    MQTTCommand cmd;
    strncpy(cmd.command, command, sizeof(cmd.command) - 1);
    cmd.command[sizeof(cmd.command) - 1] = '\0';
    strncpy(cmd.payload, payload, sizeof(cmd.payload) - 1);
    cmd.payload[sizeof(cmd.payload) - 1] = '\0';

    // Non-blocking send
    return xQueueSend(mqttCommandQueue, &cmd, 0) == pdTRUE;
}
