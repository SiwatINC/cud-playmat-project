#include "MQTTHandler.h"
#include "MQTTQueues.h"

// External reference to embedded certificate bundle
extern const uint8_t rootca_crt_bundle_start[] asm("_binary_src_certs_x509_crt_bundle_bin_start");
extern const uint8_t rootca_crt_bundle_end[] asm("_binary_src_certs_x509_crt_bundle_bin_end");

MQTTHandler mqttHandler;

MQTTHandler::MQTTHandler()
    : _messageCallback(nullptr),
      _deviceName(DEVICE_NAME),
      _connected(false),
      _lastReconnectAttempt(0) {}

void MQTTHandler::begin() {
    // Build client ID
    char clientId[32];
    snprintf(clientId, sizeof(clientId), "%s_%llX", _deviceName, ESP.getEfuseMac());
    _client.setClientId(clientId);

    // Build MQTT server URI based on config (use member variable for persistence)
#if MQTT_USE_WSS
    snprintf(_mqttUri, sizeof(_mqttUri), "wss://%s:%d%s", MQTT_HOST, MQTT_PORT, MQTT_WS_PATH);
    _client.setServer(_mqttUri);
    // Use embedded CA certificate bundle for TLS validation
    _client.setCACertBundle(rootca_crt_bundle_start, rootca_crt_bundle_end - rootca_crt_bundle_start);

    // Set SNI (Server Name Indication) for proper certificate validation
    esp_mqtt_client_config_t* config = _client.getMqttConfig();
    if (config) {
        // Skip common name check should be false to enable proper SNI validation
        config->skip_cert_common_name_check = false;
        // Set keepalive interval (seconds) to prevent connection timeout
        config->keepalive = 60;
        // Set network timeout (milliseconds)
        config->network_timeout_ms = 10000;
        Serial.printf("SNI hostname: %s, keepalive: %ds\n", MQTT_HOST, config->keepalive);
    }
#else
    snprintf(_mqttUri, sizeof(_mqttUri), "mqtt://%s:%d", MQTT_HOST, MQTT_PORT);
    _client.setServer(_mqttUri);
#endif

    // Set credentials if provided
    if (strlen(MQTT_USERNAME) > 0) {
        _client.setCredentials(MQTT_USERNAME, MQTT_PASSWORD);
    }

    // Set callbacks
    _client.onConnect([this](bool sessionPresent) {
        this->onConnect(sessionPresent);
    });

    _client.onDisconnect([this](bool sessionPresent) {
        this->onDisconnect(0);
    });

    _client.onMessage([this](char* topic, char* payload, int retain, int qos, bool dup) {
        this->onMessage(topic, payload, {}, 0, 0, 0);
    });

    Serial.println("MQTT Handler initialized");
#if MQTT_USE_WSS
    Serial.print("Broker: wss://");
#else
    Serial.print("Broker: mqtt://");
#endif
    Serial.print(MQTT_HOST);
    Serial.print(":");
    Serial.println(MQTT_PORT);
}

void MQTTHandler::loop() {
    // PsychicMqttClient is fully async, no loop() needed
    // Just handle auto-reconnect if needed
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

    Serial.printf("[%lu] Publishing to %s: %s\n", millis(), topic.c_str(), payload.c_str());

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

    // Publish current sound ID so UI stays in sync
    if (strlen(currentSoundId) > 0) {
        publishStatus("soundId", currentSoundId);
    }
}

void MQTTHandler::onDisconnect(int8_t reason) {
    _connected = false;
    Serial.print("Disconnected from MQTT broker, reason: ");
    Serial.println(reason);
}

void MQTTHandler::onMessage(const char* topic, const char* payload,
                            int properties, size_t len, size_t index, size_t total) {
    // Payload is already null-terminated by PsychicMqttClient
    String payloadStr = String(payload);

    Serial.print("Message received [");
    Serial.print(topic);
    Serial.print("]: ");
    Serial.println(payloadStr);

    // Call user callback if set
    if (_messageCallback) {
        _messageCallback(String(topic), payloadStr);
    }
}
