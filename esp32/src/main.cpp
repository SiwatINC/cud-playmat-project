#include <WiFi.h>
#include <SPIFFS.h>
#include "Audio.h"
#include "SD.h"
#include "FS.h"
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include <WiFiManager.h>
#include <Preferences.h>
#include "config.h"
#include "MQTTHandler.h"
#include "MyDownloader.h"
#include "SerialConfig.h"

// Forward declarations
void ButtonTask(void* parameter);
void WifiTask(void* parameter);

// State variables
bool state = 1;
int pushC = 0;
uint8_t soundSelect = 0;
bool soundStart = 0;
bool alertMode = 0;
bool notWaitMusic = 0;
bool disableButton = 0;
int playtime = 0;
uint8_t volume = DEFAULT_VOLUME;

// Objects
MyDownloader downloader;
Audio audio;

TaskHandle_t buttonTaskHandle;
TaskHandle_t wifiTaskHandle;
Preferences preferences;

// WiFiManager instance
WiFiManager wifiManager;
bool forceConfig = false;

void changeVol(uint8_t* vol, uint8_t value) {
    *vol = value;
}

void playSound(int slot_number = 0) {
    if (notWaitMusic || audio.isRunning() == 0) {
        String slotName = "/slot";
        slotName += String(slot_number);
        slotName += ".mp3";
        soundStart = audio.connecttoFS(SPIFFS, slotName.c_str());
        if (soundStart) {
            mqttHandler.publishStatus("musicStart", "1");
            playtime = millis();
            digitalWrite(LED_PIN, 1);
        }
    }
}

void sendFeedBack(uint8_t n) {
    // Wait for connection if needed
    int attempts = 0;
    while (!mqttHandler.connected() && attempts < 10) {
        mqttHandler.loop();
        delay(200);
        attempts++;
    }
    mqttHandler.publishStatus("feedBackState", String(n));
}

// Extract command from topic: playmat/cmd/{device}/{command}
String extractCommand(const String& topic) {
    // Topic format: playmat/cmd/device_name/command or playmat/cmd/device_name/download/0
    String prefix = String(TOPIC_CMD_PREFIX) + "/" + String(DEVICE_NAME) + "/";
    if (topic.startsWith(prefix)) {
        return topic.substring(prefix.length());
    }
    return "";
}

void mqttCallback(const String& topic, const String& message) {
    Serial.print("Message arrived [");
    Serial.print(topic);
    Serial.print("] ");
    Serial.println(message);

    String command = extractCommand(topic);

    if (command == "play") {
        if (notWaitMusic || audio.isRunning() == 0) {
            digitalWrite(LED_PIN, 1);
            playSound(message.toInt());
        }
    } else if (command == "select") {
        soundSelect = message.toInt();
    } else if (command == "setalert") {
        alertMode = message.toInt();
    } else if (command == "notWaitMusic") {
        notWaitMusic = message.toInt();
    } else if (command == "disableButton") {
        disableButton = message.toInt();
    } else if (command == "formatSPIFF") {
        bool formatted = SPIFFS.format();
        Serial.println("formatSPIFF");
        if (formatted) {
            sendFeedBack(1);
        } else {
            sendFeedBack(2);
        }
    } else if (command == "delSPIFF") {
        int slot_number = message.toInt();
        bool deleted = SPIFFS.remove(String("/slot" + String(slot_number) + ".mp3"));
        if (deleted) {
            sendFeedBack(1);
        } else {
            sendFeedBack(2);
        }
    } else if (command == "showFiles") {
        File root = SPIFFS.open("/");
        File file = root.openNextFile();
        String filesShow;
        while (file) {
            filesShow += file.name();
            filesShow += " ";
            file = root.openNextFile();
        }
        if (filesShow.length() == 0) {
            filesShow += "none";
        }
        mqttHandler.publishStatus("showFiles", filesShow);
    } else if (command.startsWith("download/")) {
        // Extract slot number from command: download/0, download/1, etc.
        int slot_number = command.substring(9).toInt();
        String slotName = "/slot";
        slotName += String(slot_number);
        slotName += ".mp3";
        audio.pauseResume();
        sendFeedBack(0);
        if (downloader.downloadAndSaveFile(message, slotName.c_str())) {
            sendFeedBack(1);
        } else {
            sendFeedBack(2);
        }
        if (!SPIFFS.begin(true)) {
            Serial.println("An error occurred while mounting SPIFFS");
        }
        audio.pauseResume();
    } else if (command == "vol") {
        Serial.println("change vol to " + message);
        audio.setVolume(message.toInt());
        changeVol(&volume, message.toInt());
    }
}

void setup() {
    Serial.begin(9600);
    Serial.println("Starting Playmat Device...");
    preferences.begin("config");

    pinMode(CONFIG_PIN, INPUT_PULLUP);
    wifiManager.setConnectTimeout(10);

    if (digitalRead(CONFIG_PIN) == LOW) {
        // Run config portal if button pressed
        forceConfig = true;
        if (!wifiManager.startConfigPortal(DEVICE_NAME)) {
            Serial.println("Failed to connect and hit timeout");
            delay(3000);
            ESP.restart();
            delay(5000);
        }
    } else {
        wifiManager.setEnableConfigPortal(false);
    }

    xTaskCreate(ButtonTask, "Button Task", 10000, NULL, 1, &buttonTaskHandle);
    delay(300);
    xTaskCreate(WifiTask, "Wifi Task", 10000, NULL, 2, &wifiTaskHandle);
}

void WifiTask(void* parameter) {
    if (!forceConfig) {
        while (!wifiManager.autoConnect(DEVICE_NAME)) {
            Serial.println("Failed to connect and hit timeout");
            delay(2000);
        }
    }

    Serial.println("Connected to WiFi");
    Serial.println("IP: " + WiFi.localIP().toString());

    // Initialize MQTT handler
    mqttHandler.setCallback(mqttCallback);
    mqttHandler.begin();
    mqttHandler.connect();

    // Initialize serial config (always-on command handler)
    wifiSerialConfig.begin();

    while (1) {
        mqttHandler.loop();
        wifiSerialConfig.loop();  // Handle serial commands
        vTaskDelay(100 / portTICK_PERIOD_MS);
    }
}

void DebounceMode() {
    if (digitalRead(TRIGGER_PIN) == LOW && state == 1) {
        pushC++;
        playSound(soundSelect);
        mqttHandler.publishStatus("gotPush", "1");
        state = 0;
    } else if (digitalRead(TRIGGER_PIN) == HIGH) {
        if (state == 0) {
            mqttHandler.publishStatus("gotPush", "0");
        }
        state = 1;
    }
}

void AlertMode() {
    if (digitalRead(TRIGGER_PIN) == LOW) {
        if (state == 1) {
            mqttHandler.publishStatus("gotPush", "1");
            pushC++;
            state = 0;
        }
        playSound(soundSelect);
    } else if (digitalRead(TRIGGER_PIN) == HIGH) {
        if (state == 0) {
            mqttHandler.publishStatus("gotPush", "0");
        }
        state = 1;
    }
}

void ButtonTask(void* parameter) {
    if (!SPIFFS.begin(true)) {
        Serial.println("An error occurred while mounting SPIFFS");
    }
    Serial.println("SPIFFS mounted successfully");

    audio.setPinout(I2S_BCLK, I2S_LRC, I2S_DOUT);
    pinMode(TRIGGER_PIN, INPUT_PULLUP);
    pinMode(LED_PIN, OUTPUT);

    while (1) {
        if (!disableButton) {
            if (alertMode) {
                AlertMode();
            } else {
                DebounceMode();
            }
        }

        audio.setVolume(volume);
        audio.loop();
        vTaskDelay(1 / portTICK_PERIOD_MS);

        if (audio.isRunning() == 0) {
            if (soundStart) {
                soundStart = 0;
                mqttHandler.publishStatus("musicEnd", String(millis() - playtime));
            }
            digitalWrite(LED_PIN, 0);
        }
    }
}

void loop() {
    // Empty - using FreeRTOS tasks
}
