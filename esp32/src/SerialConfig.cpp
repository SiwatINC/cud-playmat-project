#include "SerialConfig.h"
#include "config.h"

WifiSerialConfig wifiSerialConfig;  // Global instance

WifiSerialConfig::WifiSerialConfig() {
    _buffer = "";
}

void WifiSerialConfig::begin() {
    // Serial already initialized in setup()
    Serial.println("\n=== Serial Config Ready ===");
    Serial.println("Device: " + String(DEVICE_NAME));
    Serial.println("Send JSON commands anytime");
    Serial.println("Example: {\"cmd\":\"wifi\",\"ssid\":\"MyWiFi\",\"pass\":\"secret\"}");
    Serial.println("Commands: wifi, get_wifi, get_status, get_device, reset_wifi");
}

void WifiSerialConfig::loop() {
    // Non-blocking serial read
    while (Serial.available()) {
        char c = Serial.read();

        if (c == '\n' || c == '\r') {
            if (_buffer.length() > 0) {
                processCommand(_buffer);
                _buffer = "";
            }
        } else {
            _buffer += c;

            // Prevent buffer overflow
            if (_buffer.length() > 512) {
                sendResponse("error", "Command too long");
                _buffer = "";
            }
        }
    }
}

void WifiSerialConfig::processCommand(const String& jsonStr) {
    StaticJsonDocument<512> doc;
    DeserializationError error = deserializeJson(doc, jsonStr);

    if (error) {
        sendResponse("error", "Invalid JSON");
        return;
    }

    const char* cmd = doc["cmd"];
    if (!cmd) {
        sendResponse("error", "Missing 'cmd' field");
        return;
    }

    // Route commands
    if (strcmp(cmd, "wifi") == 0) {
        handleWifiCommand(doc);
    } else if (strcmp(cmd, "get_wifi") == 0) {
        handleGetWifi();
    } else if (strcmp(cmd, "get_status") == 0) {
        handleGetStatus();
    } else if (strcmp(cmd, "reset_wifi") == 0) {
        handleResetWifi();
    } else if (strcmp(cmd, "get_device") == 0) {
        handleGetDevice();
    } else {
        sendResponse("error", "Unknown command");
    }
}

void WifiSerialConfig::handleWifiCommand(JsonDocument& doc) {
    const char* ssid = doc["ssid"];
    const char* pass = doc["pass"];

    if (!ssid || strlen(ssid) == 0) {
        sendResponse("error", "SSID required");
        return;
    }

    Serial.println("Configuring WiFi: " + String(ssid));

    // Disconnect current WiFi
    WiFi.disconnect();
    delay(100);

    // Connect with new credentials (this saves to NVS)
    WiFi.begin(ssid, pass ? pass : "");

    // Wait for connection
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 40) {
        delay(500);
        Serial.print(".");
        attempts++;
    }
    Serial.println();

    if (WiFi.status() == WL_CONNECTED) {
        StaticJsonDocument<128> data;
        data["ip"] = WiFi.localIP().toString();
        data["ssid"] = ssid;
        sendResponse("ok", "WiFi configured and connected", &data);
    } else {
        sendResponse("error", "Failed to connect to WiFi");
    }
}

void WifiSerialConfig::handleGetWifi() {
    StaticJsonDocument<128> data;
    data["ssid"] = WiFi.SSID();
    data["connected"] = WiFi.isConnected();

    if (WiFi.isConnected()) {
        data["ip"] = WiFi.localIP().toString();
        data["rssi"] = WiFi.RSSI();
    }

    sendResponse("ok", "WiFi status", &data);
}

void WifiSerialConfig::handleGetStatus() {
    StaticJsonDocument<256> data;
    data["device"] = DEVICE_NAME;
    data["wifi_connected"] = WiFi.isConnected();

    if (WiFi.isConnected()) {
        data["ip"] = WiFi.localIP().toString();
        data["ssid"] = WiFi.SSID();
    }

    data["free_heap"] = ESP.getFreeHeap();
    data["uptime"] = millis() / 1000;

    sendResponse("ok", "Device status", &data);
}

void WifiSerialConfig::handleResetWifi() {
    WiFi.disconnect(true);  // true = erase saved credentials
    delay(100);
    sendResponse("ok", "WiFi credentials cleared");
}

void WifiSerialConfig::handleGetDevice() {
    StaticJsonDocument<64> data;
    data["device"] = DEVICE_NAME;
    sendResponse("ok", "Device info", &data);
}

void WifiSerialConfig::sendResponse(const char* status, const char* msg, JsonDocument* data) {
    StaticJsonDocument<512> response;
    response["status"] = status;
    response["msg"] = msg;

    if (data) {
        response["data"] = *data;
    }

    serializeJson(response, Serial);
    Serial.println();
}
