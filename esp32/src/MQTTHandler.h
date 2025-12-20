#ifndef MQTT_HANDLER_H
#define MQTT_HANDLER_H

#include <Arduino.h>
#include <WiFi.h>
#include <PsychicMqttClient.h>
#include "config.h"

typedef void (*MQTTMessageCallback)(const String& topic, const String& payload);

class MQTTHandler {
public:
    MQTTHandler();

    void begin();
    void loop();
    bool connect();
    void disconnect();
    bool connected();

    bool publish(const String& topic, const String& payload);
    bool subscribe(const String& topic);

    void setCallback(MQTTMessageCallback callback);
    void setDeviceName(const char* name);

    // Convenience methods for standard topics
    bool publishStatus(const String& eventType, const String& payload);
    bool subscribeCommands();

private:
    PsychicMqttClient _client;
    MQTTMessageCallback _messageCallback;
    const char* _deviceName;
    bool _connected;
    unsigned long _lastReconnectAttempt;

    void onConnect(bool sessionPresent);
    void onDisconnect(int8_t reason);
    void onMessage(const char* topic, const char* payload,
                   PsychicMqttMessageProperties properties,
                   size_t len, size_t index, size_t total);

    String buildStatusTopic(const String& eventType);
    String buildCommandSubscription();
};

extern MQTTHandler mqttHandler;

#endif // MQTT_HANDLER_H
