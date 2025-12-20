#ifndef SERIAL_TASK_H
#define SERIAL_TASK_H

#include <Arduino.h>
#include <ArduinoJson.h>
#include <WiFi.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>

enum SerialCommandType {
    CMD_WIFI_CONNECT,
    CMD_WIFI_RESET,
    CMD_GET_WIFI,
    CMD_GET_STATUS,
    CMD_GET_DEVICE
};

struct SerialCommand {
    SerialCommandType type;
    uint32_t requestId;
    char ssid[33];
    char password[65];
};

enum SerialResponseStatus {
    RESP_OK,
    RESP_ERROR
};

struct SerialResponse {
    uint32_t requestId;
    SerialResponseStatus status;
    char message[128];
    char jsonData[256];
};

extern QueueHandle_t serialCommandQueue;
extern QueueHandle_t serialResponseQueue;

class SerialParser {
public:
    static bool parseCommand(const String& jsonStr, SerialCommand& cmd);
    static String formatResponse(const SerialResponse& resp);
    static String formatErrorResponse(const char* msg);
    static String getWifiStatus();
    static String getDeviceStatus();
    static String getDeviceName();
};

void SerialTask(void* parameter);

#endif
