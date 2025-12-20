#include "WifiCommandHandler.h"
#include <ArduinoJson.h>

WifiCommandHandler wifiCommandHandler;

WifiCommandHandler::WifiCommandHandler()
    : _state(WIFI_STATE_IDLE),
      _connectAttempts(0),
      _currentRequestId(0) {
    _connectSsid[0] = '\0';
    _connectPassword[0] = '\0';
}

void WifiCommandHandler::begin() {
    _state = WIFI_STATE_IDLE;
    _connectAttempts = 0;
    _currentRequestId = 0;
}

void WifiCommandHandler::loop() {
    updateStateMachine();
}

void WifiCommandHandler::handleCommand(const SerialCommand& cmd) {
    if (cmd.type == CMD_WIFI_CONNECT) {
        if (_state == WIFI_STATE_CONNECTING) {
            sendResponse(cmd.requestId, RESP_ERROR, "WiFi connection in progress");
            return;
        }

        strncpy(_connectSsid, cmd.ssid, sizeof(_connectSsid) - 1);
        _connectSsid[sizeof(_connectSsid) - 1] = '\0';

        strncpy(_connectPassword, cmd.password, sizeof(_connectPassword) - 1);
        _connectPassword[sizeof(_connectPassword) - 1] = '\0';

        _currentRequestId = cmd.requestId;

        Serial.println("Configuring WiFi: " + String(_connectSsid));

        WiFi.disconnect(false);  // false = don't erase saved credentials
        delay(100);

        WiFi.begin(_connectSsid, _connectPassword[0] != '\0' ? _connectPassword : NULL);

        _state = WIFI_STATE_CONNECTING;
        _connectAttempts = 0;
    } else if (cmd.type == CMD_WIFI_RESET) {
        WiFi.disconnect(true);
        delay(100);
        sendResponse(cmd.requestId, RESP_OK, "WiFi credentials cleared");
    }
}

void WifiCommandHandler::updateStateMachine() {
    if (_state == WIFI_STATE_CONNECTING) {
        wl_status_t status = WiFi.status();

        if (status == WL_CONNECTED) {
            _state = WIFI_STATE_CONNECTED;

            StaticJsonDocument<128> dataDoc;
            dataDoc["ip"] = WiFi.localIP().toString();
            dataDoc["ssid"] = _connectSsid;

            String jsonData;
            serializeJson(dataDoc, jsonData);

            sendResponse(_currentRequestId, RESP_OK, "WiFi configured and connected", jsonData.c_str());

            Serial.println("WiFi connected: " + WiFi.localIP().toString());

            _state = WIFI_STATE_IDLE;
        } else if (_connectAttempts >= 40) {
            _state = WIFI_STATE_FAILED;
            sendResponse(_currentRequestId, RESP_ERROR, "Failed to connect to WiFi");

            Serial.println("WiFi connection failed");

            _state = WIFI_STATE_IDLE;
        } else {
            _connectAttempts++;
        }
    }
}

void WifiCommandHandler::sendResponse(uint32_t requestId, SerialResponseStatus status, const char* msg, const char* jsonData) {
    SerialResponse resp;
    resp.requestId = requestId;
    resp.status = status;

    strncpy(resp.message, msg, sizeof(resp.message) - 1);
    resp.message[sizeof(resp.message) - 1] = '\0';

    if (jsonData && strlen(jsonData) > 0) {
        strncpy(resp.jsonData, jsonData, sizeof(resp.jsonData) - 1);
        resp.jsonData[sizeof(resp.jsonData) - 1] = '\0';
    } else {
        resp.jsonData[0] = '\0';
    }

    xQueueSend(serialResponseQueue, &resp, pdMS_TO_TICKS(500));
}
