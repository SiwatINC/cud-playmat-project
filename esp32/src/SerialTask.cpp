#include "SerialTask.h"
#include "config.h"

QueueHandle_t serialCommandQueue = NULL;
QueueHandle_t serialResponseQueue = NULL;

static uint32_t nextRequestId = 1;

bool SerialParser::parseCommand(const String& jsonStr, SerialCommand& cmd) {
    StaticJsonDocument<512> doc;
    DeserializationError error = deserializeJson(doc, jsonStr);

    if (error) {
        return false;
    }

    const char* cmdStr = doc["cmd"];
    if (!cmdStr) {
        return false;
    }

    if (strcmp(cmdStr, "wifi") == 0) {
        cmd.type = CMD_WIFI_CONNECT;
        const char* ssid = doc["ssid"];
        const char* pass = doc["pass"];

        if (!ssid || strlen(ssid) == 0) {
            return false;
        }

        strncpy(cmd.ssid, ssid, sizeof(cmd.ssid) - 1);
        cmd.ssid[sizeof(cmd.ssid) - 1] = '\0';

        if (pass) {
            strncpy(cmd.password, pass, sizeof(cmd.password) - 1);
            cmd.password[sizeof(cmd.password) - 1] = '\0';
        } else {
            cmd.password[0] = '\0';
        }
    } else if (strcmp(cmdStr, "reset_wifi") == 0) {
        cmd.type = CMD_WIFI_RESET;
    } else if (strcmp(cmdStr, "get_wifi") == 0) {
        cmd.type = CMD_GET_WIFI;
    } else if (strcmp(cmdStr, "get_status") == 0) {
        cmd.type = CMD_GET_STATUS;
    } else if (strcmp(cmdStr, "get_device") == 0) {
        cmd.type = CMD_GET_DEVICE;
    } else {
        return false;
    }

    return true;
}

String SerialParser::formatResponse(const SerialResponse& resp) {
    StaticJsonDocument<512> doc;
    doc["status"] = (resp.status == RESP_OK) ? "ok" : "error";
    doc["msg"] = resp.message;

    if (resp.jsonData[0] != '\0') {
        StaticJsonDocument<256> dataDoc;
        DeserializationError error = deserializeJson(dataDoc, resp.jsonData);
        if (!error) {
            doc["data"] = dataDoc;
        }
    }

    String output;
    serializeJson(doc, output);
    return output;
}

String SerialParser::formatErrorResponse(const char* msg) {
    StaticJsonDocument<256> doc;
    doc["status"] = "error";
    doc["msg"] = msg;

    String output;
    serializeJson(doc, output);
    return output;
}

String SerialParser::getWifiStatus() {
    StaticJsonDocument<256> doc;
    doc["status"] = "ok";
    doc["msg"] = "WiFi status";

    StaticJsonDocument<128> data;
    data["ssid"] = WiFi.SSID();
    data["connected"] = WiFi.isConnected();

    if (WiFi.isConnected()) {
        data["ip"] = WiFi.localIP().toString();
        data["rssi"] = WiFi.RSSI();
    }

    doc["data"] = data;

    String output;
    serializeJson(doc, output);
    return output;
}

String SerialParser::getDeviceStatus() {
    StaticJsonDocument<256> doc;
    doc["status"] = "ok";
    doc["msg"] = "Device status";

    StaticJsonDocument<256> data;
    data["device"] = DEVICE_NAME;
    data["wifi_connected"] = WiFi.isConnected();

    if (WiFi.isConnected()) {
        data["ip"] = WiFi.localIP().toString();
        data["ssid"] = WiFi.SSID();
    }

    data["free_heap"] = ESP.getFreeHeap();
    data["uptime"] = millis() / 1000;

    doc["data"] = data;

    String output;
    serializeJson(doc, output);
    return output;
}

String SerialParser::getDeviceName() {
    StaticJsonDocument<128> doc;
    doc["status"] = "ok";
    doc["msg"] = "Device info";

    StaticJsonDocument<64> data;
    data["device"] = DEVICE_NAME;

    doc["data"] = data;

    String output;
    serializeJson(doc, output);
    return output;
}

void SerialTask(void* parameter) {
    String buffer = "";

    Serial.println("\n=== Serial Config Ready ===");
    Serial.println("Device: " + String(DEVICE_NAME));
    Serial.println("Send JSON commands anytime");
    Serial.println("Example: {\"cmd\":\"wifi\",\"ssid\":\"MyWiFi\",\"pass\":\"secret\"}");
    Serial.println("Commands: wifi, get_wifi, get_status, get_device, reset_wifi");

    while (1) {
        while (Serial.available()) {
            char c = Serial.read();

            if (c == '\n' || c == '\r') {
                if (buffer.length() > 0) {
                    SerialCommand cmd;

                    if (!SerialParser::parseCommand(buffer, cmd)) {
                        Serial.println(SerialParser::formatErrorResponse("Invalid JSON or command"));
                        buffer = "";
                        continue;
                    }

                    cmd.requestId = nextRequestId++;

                    if (cmd.type == CMD_GET_WIFI) {
                        Serial.println(SerialParser::getWifiStatus());
                    } else if (cmd.type == CMD_GET_STATUS) {
                        Serial.println(SerialParser::getDeviceStatus());
                    } else if (cmd.type == CMD_GET_DEVICE) {
                        Serial.println(SerialParser::getDeviceName());
                    } else {
                        if (xQueueSend(serialCommandQueue, &cmd, pdMS_TO_TICKS(100)) != pdTRUE) {
                            Serial.println(SerialParser::formatErrorResponse("Command queue full"));
                        } else {
                            SerialResponse resp;
                            if (xQueueReceive(serialResponseQueue, &resp, pdMS_TO_TICKS(30000)) == pdTRUE) {
                                if (resp.requestId == cmd.requestId) {
                                    Serial.println(SerialParser::formatResponse(resp));
                                } else {
                                    Serial.println(SerialParser::formatErrorResponse("Response ID mismatch"));
                                }
                            } else {
                                Serial.println(SerialParser::formatErrorResponse("Command timeout"));
                            }
                        }
                    }

                    buffer = "";
                }
            } else {
                buffer += c;

                if (buffer.length() > 512) {
                    Serial.println(SerialParser::formatErrorResponse("Command too long"));
                    buffer = "";
                }
            }
        }

        vTaskDelay(10 / portTICK_PERIOD_MS);
    }
}
