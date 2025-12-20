#ifndef WIFI_COMMAND_HANDLER_H
#define WIFI_COMMAND_HANDLER_H

#include <Arduino.h>
#include <WiFi.h>
#include "SerialTask.h"

enum WifiState {
    WIFI_STATE_IDLE,
    WIFI_STATE_CONNECTING,
    WIFI_STATE_CONNECTED,
    WIFI_STATE_FAILED
};

class WifiCommandHandler {
public:
    WifiCommandHandler();
    void begin();
    void loop();
    void handleCommand(const SerialCommand& cmd);

private:
    WifiState _state;
    uint32_t _connectAttempts;
    uint32_t _currentRequestId;
    char _connectSsid[33];
    char _connectPassword[65];

    void updateStateMachine();
    void sendResponse(uint32_t requestId, SerialResponseStatus status, const char* msg, const char* jsonData = "");
};

extern WifiCommandHandler wifiCommandHandler;

#endif
