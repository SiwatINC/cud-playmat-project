#include "MQTTHandler.h"

MQTTHandler mqttHandler;

MQTTHandler::MQTTHandler()
    : _messageCallback(nullptr),
      _deviceName(DEVICE_NAME),
      _connected(false),
      _lastReconnectAttempt(0) {}

void MQTTHandler::begin() {
    // Configure the MQTT client
    _client.setServer(MQTT_HOST, MQTT_PORT);
    _client.setClientId(String(_deviceName) + "_" + String(ESP.getEfuseMac(), HEX));

#if MQTT_USE_WSS
    // Enable WebSocket mode with SSL
    _client.setSecure(true);
    _client.setInsecure(); // Skip certificate validation
#endif

    // Set credentials if provided
    if (strlen(MQTT_USERNAME) > 0) {
        _client.setCredentials(MQTT_USERNAME, MQTT_PASSWORD);
    }

    // Set callbacks using lambdas
    _client.onConnect([this](bool sessionPresent) {
        this->onConnect(sessionPresent);
    });

    _client.onDisconnect([this](int8_t reason) {
        this->onDisconnect(reason);
    });

    _client.onMessage([this](const char* topic, const char* payload,
                             PsychicMqttMessageProperties properties,
                             size_t len, size_t index, size_t total) {
        this->onMessage(topic, payload, properties, len, index, total);
    });

    Serial.println("MQTT Handler initialized");
    Serial.print("Broker: ");
    Serial.print(MQTT_HOST);
    Serial.print(":");
    Serial.println(MQTT_PORT);
#if MQTT_USE_WSS
    Serial.println("Mode: WebSocket Secure (WSS)");
#else
    Serial.println("Mode: TCP");
#endif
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

void MQTTHandler::onDisconnect(int8_t reason) {
    _connected = false;
    Serial.print("Disconnected from MQTT broker, reason: ");
    Serial.println(reason);
}

void MQTTHandler::onMessage(const char* topic, const char* payload,
                            PsychicMqttMessageProperties properties,
                            size_t len, size_t index, size_t total) {
    // Convert payload to String
    String payloadStr = String(payload).substring(0, len);

    Serial.print("Message received [");
    Serial.print(topic);
    Serial.print("]: ");
    Serial.println(payloadStr);

    // Call user callback if set
    if (_messageCallback) {
        _messageCallback(String(topic), payloadStr);
    }
}
