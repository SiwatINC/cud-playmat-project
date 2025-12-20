#include "CommandTask.h"
#include "MQTTQueues.h"
#include "MyDownloader.h"
#include "Audio.h"
#include "config.h"
#include <SPIFFS.h>

// External references from main.cpp
extern MyDownloader downloader;
extern Audio audio;
extern uint8_t soundSelect;
extern bool alertMode;
extern bool notWaitMusic;
extern bool disableButton;
extern uint8_t volume;
extern void playSound(int slot_number);
extern void changeVol(uint8_t* vol, uint8_t value);

static void handleCommand(const char* command, const char* payload) {
    String cmd = String(command);
    String msg = String(payload);

    Serial.printf("CommandTask handling: %s = %s\n", command, payload);

    if (cmd == "play") {
        playSound(msg.toInt());
    } else if (cmd == "select") {
        soundSelect = msg.toInt();
    } else if (cmd == "setalert") {
        alertMode = msg.toInt();
    } else if (cmd == "notWaitMusic") {
        notWaitMusic = msg.toInt();
    } else if (cmd == "disableButton") {
        disableButton = msg.toInt();
    } else if (cmd == "formatSPIFF") {
        bool formatted = SPIFFS.format();
        Serial.println("formatSPIFF");
        mqttQueueStatus("feedBackState", formatted ? "1" : "2");
    } else if (cmd == "delSPIFF") {
        int slot_number = msg.toInt();
        bool deleted = SPIFFS.remove(String("/slot" + String(slot_number) + ".mp3"));
        mqttQueueStatus("feedBackState", deleted ? "1" : "2");
    } else if (cmd == "showFiles") {
        File root = SPIFFS.open("/");
        File file = root.openNextFile();
        String filesShow;
        while (file) {
            filesShow += file.name();
            filesShow += " ";
            file = root.openNextFile();
        }
        if (filesShow.length() == 0) {
            filesShow = "none";
        }
        mqttQueueStatus("showFiles", filesShow.c_str());
    } else if (cmd.startsWith("download/")) {
        // Block button actions during download
        downloadInProgress = true;

        // Send feedback IMMEDIATELY (non-blocking via queue)
        mqttQueueStatus("feedBackState", "0");

        // Extract slot number from command: download/0, download/1, etc.
        int slot_number = cmd.substring(9).toInt();
        String slotName = "/slot";
        slotName += String(slot_number);
        slotName += ".mp3";

        // Construct full URL if message is a relative path
        String downloadUrl = msg;
        if (msg.startsWith("/")) {
            downloadUrl = String(MQTT_AUDIO_BASE_URL) + msg;
        }

        // Pause audio during download
        audio.pauseResume();

        bool downloadSuccess = downloader.downloadAndSaveFile(downloadUrl, slotName.c_str());

        // Remount SPIFFS after download
        if (!SPIFFS.begin(true)) {
            Serial.println("An error occurred while mounting SPIFFS");
        }

        // Send completion feedback (non-blocking via queue)
        mqttQueueStatus("feedBackState", downloadSuccess ? "1" : "2");

        // Resume audio
        audio.pauseResume();

        // Re-enable button actions
        downloadInProgress = false;
    } else if (cmd == "vol") {
        Serial.println("change vol to " + msg);
        audio.setVolume(msg.toInt());
        changeVol(&volume, msg.toInt());
    } else if (cmd == "soundId") {
        // Set the current sound ID (for UI sync)
        saveSoundId(msg.c_str());
        // Echo back to confirm
        mqttQueueStatus("soundId", currentSoundId);
    } else {
        Serial.printf("Unknown command: %s\n", command);
    }
}

void CommandTask(void* parameter) {
    Serial.println("CommandTask started");

    MQTTCommand cmd;
    while (1) {
        // Block waiting for commands
        if (xQueueReceive(mqttCommandQueue, &cmd, portMAX_DELAY) == pdTRUE) {
            handleCommand(cmd.command, cmd.payload);
        }
    }
}
