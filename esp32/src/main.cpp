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
#include "MQTTQueues.h"
#include "MQTTTask.h"
#include "CommandTask.h"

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
TaskHandle_t mqttTaskHandle;
TaskHandle_t commandTaskHandle;
Preferences preferences;

// WiFiManager instance
WiFiManager wifiManager;
bool forceConfig = false;

void changeVol(uint8_t* vol, uint8_t value) {
    *vol = value;
}

void playSound(int slot_number) {
    if (notWaitMusic || audio.isRunning() == 0) {
        String slotName = "/slot";
        slotName += String(slot_number);
        slotName += ".mp3";

        Serial.printf("[%lu] audio.connecttoFS start\n", millis());
        soundStart = audio.connecttoFS(SPIFFS, slotName.c_str());
        Serial.printf("[%lu] audio.connecttoFS end\n", millis());

        if (soundStart) {
            // Publish sound ID with musicStart so UI knows which sound is playing
            mqttQueueStatus("musicStart", currentSoundId);
            playtime = millis();
            digitalWrite(LED_PIN, 1);
        } else {
            Serial.printf("Failed to play %s\n", slotName.c_str());
        }
    }
}

void setup() {
    Serial.begin(9600);
    Serial.println("Starting Playmat Device...");
    preferences.begin("config");

    Serial.println("Creating queues...");
    Serial.flush();

    // Create serial communication queues
    serialCommandQueue = xQueueCreate(4, sizeof(SerialCommand));
    serialResponseQueue = xQueueCreate(8, sizeof(SerialResponse));

    if (serialCommandQueue == NULL || serialResponseQueue == NULL) {
        Serial.println("Failed to create serial queues!");
        Serial.flush();
        ESP.restart();
    }

    // Initialize MQTT queues
    initMQTTQueues();

    // Load saved sound ID
    loadSoundId();

    Serial.println("Queues created successfully");
    Serial.flush();

    // Initialize WiFi command handler
    Serial.println("Initializing WiFi handler...");
    Serial.flush();
    wifiCommandHandler.begin();
    Serial.println("WiFi handler initialized");
    Serial.flush();

    // Create tasks
    BaseType_t result;

    // Pin audio/button task to core 1 (APP_CPU) - keeps it separate from network
    result = xTaskCreatePinnedToCore(ButtonTask, "Button Task", 10000, NULL, 1, &buttonTaskHandle, 1);
    Serial.println("ButtonTask created on core 1: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    delay(100);

    result = xTaskCreate(SerialTask, "Serial Task", 4096, NULL, 1, &serialTaskHandle);
    Serial.println("SerialTask created: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    delay(100);

    // Pin WiFi task to core 0 (PRO_CPU) - where WiFi driver runs
    result = xTaskCreatePinnedToCore(WifiTask, "Wifi Task", 8192, NULL, 2, &wifiTaskHandle, 0);
    Serial.println("WifiTask created on core 0: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    delay(100);

    // Pin MQTT task to core 0 (PRO_CPU) - same core as WiFi for efficient network I/O
    result = xTaskCreatePinnedToCore(MQTTTask, "MQTT Task", 8192, NULL, 2, &mqttTaskHandle, 0);
    Serial.println("MQTTTask created on core 0: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    delay(100);

    result = xTaskCreate(CommandTask, "Command Task", 10240, NULL, 1, &commandTaskHandle);
    Serial.println("CommandTask created: " + String(result == pdPASS ? "OK" : "FAIL"));
    Serial.flush();

    Serial.println("All tasks created");
    Serial.flush();

    delay(500);
}

void WifiTask(void* parameter) {
    Serial.println("WifiTask started");
    bool timeSync = false;
    bool autoConnectAttempted = false;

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

                // Signal that WiFi is ready for MQTT
                wifiReady = true;
                Serial.println("WiFi ready signal sent to MQTTTask");
            } else {
                Serial.println("\nFailed to sync time");
                timeSync = false;
            }
        }

        // Reset flag if WiFi disconnects
        if (!WiFi.isConnected()) {
            if (timeSync) {
                timeSync = false;
                wifiReady = false;
            }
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
            mqttQueueStatus("gotPush", "1");
            state = 0;
        }
    } else if (digitalRead(TRIGGER_PIN) == HIGH) {
        if (state == 0) {
            mqttQueueStatus("gotPush", "0");
        }
        state = 1;
    }
}

void AlertMode() {
    if (digitalRead(TRIGGER_PIN) == LOW) {
        if (state == 1) {
            // Only process button press if audio is not running or notWaitMusic is enabled
            if (notWaitMusic || audio.isRunning() == 0) {
                mqttQueueStatus("gotPush", "1");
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
            mqttQueueStatus("gotPush", "0");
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
        if (!disableButton && !downloadInProgress) {
            if (alertMode) {
                AlertMode();
            } else {
                DebounceMode();
            }
        }

        audio.setVolume(volume);
        audio.loop();
        vTaskDelay(5 / portTICK_PERIOD_MS);  // Give other tasks more CPU time

        if (audio.isRunning() == 0) {
            if (soundStart) {
                uint32_t playDuration = millis() - playtime;
                mqttQueueStatus("musicEnd", String(playDuration).c_str());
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
