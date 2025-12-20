#include <WiFi.h>
#include <SPIFFS.h>
#include "Audio.h"
#include "SD.h"
#include "FS.h"
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include <WiFiManager.h>
#include <Preferences.h>
#include <time.h>
#include "config.h"
#include "MQTTHandler.h"
#include "MyDownloader.h"
#include "SerialTask.h"
#include "WifiCommandHandler.h"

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
TaskHandle_t serialTaskHandle;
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
        } else {
            Serial.printf("Failed to play %s\n", slotName.c_str());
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

        // Construct full URL if message is a relative path
        String downloadUrl = message;
        if (message.startsWith("/")) {
            downloadUrl = String(MQTT_AUDIO_BASE_URL) + message;
        }

        audio.pauseResume();
        sendFeedBack(0);
        if (downloader.downloadAndSaveFile(downloadUrl, slotName.c_str())) {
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

    Serial.println("Creating queues...");
    Serial.flush();

    // Create communication queues
    serialCommandQueue = xQueueCreate(4, sizeof(SerialCommand));
    serialResponseQueue = xQueueCreate(8, sizeof(SerialResponse));

    if (serialCommandQueue == NULL || serialResponseQueue == NULL) {
        Serial.println("Failed to create queues!");
        Serial.flush();
        ESP.restart();
    }

    Serial.println("Queues created successfully");
    Serial.flush();

    // Initialize WiFi command handler
    Serial.println("Initializing WiFi handler...");
    Serial.flush();
    wifiCommandHandler.begin();
    Serial.println("WiFi handler initialized");
    Serial.flush();

    // Create tasks BEFORE config portal check so SerialTask is always available
    BaseType_t result;

    result = xTaskCreate(ButtonTask, "Button Task", 10000, NULL, 1, &buttonTaskHandle);
    Serial.println("ButtonTask created: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    delay(100);

    result = xTaskCreate(SerialTask, "Serial Task", 4096, NULL, 1, &serialTaskHandle);
    Serial.println("SerialTask created: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    delay(100);

    result = xTaskCreate(WifiTask, "Wifi Task", 10000, NULL, 2, &wifiTaskHandle);
    Serial.println("WifiTask created: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    Serial.println("All tasks created");
    Serial.flush();

    delay(500);

    // CONFIG_PIN check disabled - use serial commands for WiFi config
    // pinMode(CONFIG_PIN, INPUT_PULLUP);
    // wifiManager.setConnectTimeout(10);
}

void WifiTask(void* parameter) {
    Serial.println("WifiTask started");
    bool mqttInitialized = false;
    bool timeSync = false;
    bool autoConnectAttempted = false;

    // Set MQTT callback but don't initialize yet
    mqttHandler.setCallback(mqttCallback);

    // Try to auto-connect using saved WiFi credentials
    WiFi.mode(WIFI_STA);
    Serial.println("Attempting to connect to saved WiFi...");
    WiFi.begin();  // Uses saved credentials from NVS

    while (1) {
        // Print WiFi status once after initial connection attempt
        if (!autoConnectAttempted && millis() > 10000) {
            autoConnectAttempted = true;
            if (WiFi.isConnected()) {
                Serial.println("Connected to saved WiFi: " + WiFi.SSID());
            } else {
                Serial.println("No saved WiFi or connection failed. Use serial to configure.");
            }
        }


        // Check for incoming serial commands (non-blocking)
        SerialCommand cmd;
        if (xQueueReceive(serialCommandQueue, &cmd, 0) == pdTRUE) {
            wifiCommandHandler.handleCommand(cmd);
        }

        // Update WiFi state machine
        wifiCommandHandler.loop();

        // Sync time via NTP when WiFi connects (required for TLS certificate validation)
        if (WiFi.isConnected() && !timeSync) {
            Serial.println("Synchronizing time via NTP...");
            configTime(0, 0, "pool.ntp.org", "time.nist.gov");

            // Wait for time to be set
            time_t now = 0;
            struct tm timeinfo = {0};
            int retry = 0;
            while (timeinfo.tm_year < (2024 - 1900) && ++retry < 15) {
                Serial.print(".");
                delay(1000);
                time(&now);
                localtime_r(&now, &timeinfo);
            }

            if (timeinfo.tm_year >= (2024 - 1900)) {
                Serial.println("\nTime synchronized!");
                char strftime_buf[64];
                strftime(strftime_buf, sizeof(strftime_buf), "%c", &timeinfo);
                Serial.printf("Current time: %s\n", strftime_buf);
                timeSync = true;
            } else {
                Serial.println("\nFailed to sync time");
                timeSync = false;
            }
        }

        // Initialize and connect MQTT once when WiFi connects AND time is synced
        if (WiFi.isConnected() && timeSync && !mqttInitialized) {
            Serial.println("WiFi connected, initializing MQTT...");
            mqttHandler.begin();
            mqttHandler.connect();
            mqttInitialized = true;
        }

        // Reset flags if WiFi disconnects
        if (!WiFi.isConnected()) {
            if (mqttInitialized) mqttInitialized = false;
            if (timeSync) timeSync = false;
        }

        // Run MQTT loop only when initialized
        if (mqttInitialized) {
            mqttHandler.loop();
        }

        vTaskDelay(100 / portTICK_PERIOD_MS);
    }
}

void DebounceMode() {
    if (digitalRead(TRIGGER_PIN) == LOW && state == 1) {
        // Only process button press if audio is not running or notWaitMusic is enabled
        if (notWaitMusic || audio.isRunning() == 0) {
            pushC++;
            playSound(soundSelect);
            mqttHandler.publishStatus("gotPush", "1");
            state = 0;
        }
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
            // Only process button press if audio is not running or notWaitMusic is enabled
            if (notWaitMusic || audio.isRunning() == 0) {
                mqttHandler.publishStatus("gotPush", "1");
                pushC++;
                state = 0;
            }
        }
        // In alert mode, continuously try to play while button is held
        if (notWaitMusic || audio.isRunning() == 0) {
            playSound(soundSelect);
        }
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
                uint32_t playDuration = millis() - playtime;
                mqttHandler.publishStatus("musicEnd", String(playDuration));
                soundStart = 0;
            }
            digitalWrite(LED_PIN, 0);
        }
    }
}

void loop() {
    // Empty - using FreeRTOS tasks
    delay(100);
}
