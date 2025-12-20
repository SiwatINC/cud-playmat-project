#include "MQTTHandler.h"

MQTTHandler mqttHandler;

MQTTHandler::MQTTHandler()
    : _messageCallback(nullptr),
      _deviceName(DEVICE_NAME),
      _connected(false),
      _lastReconnectAttempt(0) {}

void MQTTHandler::begin() {
    // Configure the MQTT client for WebSocket
    _client.setServer(MQTT_HOST, MQTT_PORT);

    // Set credentials if provided
    if (strlen(MQTT_USERNAME) > 0) {
        _client.setCredentials(MQTT_USERNAME, MQTT_PASSWORD);
    }

    // Set callbacks using lambdas that call member functions
    _client.onConnect([this](bool sessionPresent) {
        this->onConnect(sessionPresent);
    });

    _client.onDisconnect([this](espMqttClientTypes::DisconnectReason reason) {
        this->onDisconnect(reason);
    });

    _client.onMessage([this](const espMqttClientTypes::MessageProperties& properties,
                             const char* topic, const uint8_t* payload, size_t len,
                             size_t index, size_t total) {
        this->onMessage(properties, topic, payload, len, index, total);
    });

    Serial.println("MQTT Handler initialized");
}

void MQTTHandler::loop() {
    _client.loop();

    // Auto-reconnect logic
    if (!_connected && (millis() - _lastReconnectAttempt > 5000)) {
        _lastReconnectAttempt = millis();
        Serial.println("Attempting MQTT reconnection...");
        connect();
    }
}

bool MQTTHandler::connect() {
    if (_connected) return true;

    Serial.print("Connecting to MQTT broker at ");
    Serial.print(MQTT_HOST);
    Serial.print(":");
    Serial.println(MQTT_PORT);

    _client.connect();
    return true; // Connection is async, actual status updated in onConnect
}

void MQTTHandler::disconnect() {
    _client.disconnect();
    _connected = false;
}

bool MQTTHandler::connected() {
    return _connected;
}

bool MQTTHandler::publish(const String& topic, const String& payload) {
    if (!_connected) {
        Serial.println("MQTT not connected, cannot publish");
        return false;
    }

    Serial.print("Publishing to ");
    Serial.print(topic);
    Serial.print(": ");
    Serial.println(payload);

    uint16_t packetId = _client.publish(topic.c_str(), 1, false, payload.c_str());
    return packetId != 0;
}

bool MQTTHandler::subscribe(const String& topic) {
    if (!_connected) {
        Serial.println("MQTT not connected, cannot subscribe");
        return false;
    }

    Serial.print("Subscribing to ");
    Serial.println(topic);

    uint16_t packetId = _client.subscribe(topic.c_str(), 1);
    return packetId != 0;
}

void MQTTHandler::setCallback(MQTTMessageCallback callback) {
    _messageCallback = callback;
}

void MQTTHandler::setDeviceName(const char* name) {
    _deviceName = name;
}

bool MQTTHandler::publishStatus(const String& eventType, const String& payload) {
    String topic = buildStatusTopic(eventType);
    return publish(topic, payload);
}

bool MQTTHandler::subscribeCommands() {
    String topic = buildCommandSubscription();
    return subscribe(topic);
}

String MQTTHandler::buildStatusTopic(const String& eventType) {
    // Format: playmat/status/{deviceName}/{eventType}
    String topic = String(TOPIC_STATUS_PREFIX) + "/" + String(_deviceName) + "/" + eventType;
    return topic;
}

String MQTTHandler::buildCommandSubscription() {
    // Format: playmat/cmd/{deviceName}/#
    String topic = String(TOPIC_CMD_PREFIX) + "/" + String(_deviceName) + "/#";
    return topic;
}

void MQTTHandler::onConnect(bool sessionPresent) {
    _connected = true;
    Serial.println("Connected to MQTT broker");

    // Subscribe to commands for this device
    subscribeCommands();

    // Publish device start notification
    publishStatus("deviceStart", "1");
}

void MQTTHandler::onDisconnect(espMqttClientTypes::DisconnectReason reason) {
    _connected = false;
    Serial.print("Disconnected from MQTT broker, reason: ");
    Serial.println(static_cast<int>(reason));
}

void MQTTHandler::onMessage(const espMqttClientTypes::MessageProperties& properties,
                            const char* topic, const uint8_t* payload, size_t len,
                            size_t index, size_t total) {
    // Convert payload to String
    String payloadStr;
    for (size_t i = 0; i < len; i++) {
        payloadStr += (char)payload[i];
    }

    Serial.print("Message received [");
    Serial.print(topic);
    Serial.print("]: ");
    Serial.println(payloadStr);

    // Call user callback if set
    if (_messageCallback) {
        _messageCallback(String(topic), payloadStr);
    }
}
