#ifndef WIFI_SERIAL_CONFIG_H
#define WIFI_SERIAL_CONFIG_H

#include <Arduino.h>
#include <ArduinoJson.h>
#include <WiFi.h>

class WifiSerialConfig {
public:
    WifiSerialConfig();
    void begin();
    void loop();  // Call continuously from WifiTask

private:
    String _buffer;
    void processCommand(const String& jsonStr);
    void handleWifiCommand(JsonDocument& doc);
    void handleGetWifi();
    void handleGetStatus();
    void handleResetWifi();
    void handleGetDevice();
    void sendResponse(const char* status, const char* msg, JsonDocument* data = nullptr);
};

extern WifiSerialConfig wifiSerialConfig;  // Global instance

#endif
