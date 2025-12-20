#ifndef CONFIG_H
#define CONFIG_H

// ============================================
// MQTT Broker Configuration
// ============================================
#define MQTT_HOST "playmat.satitchula.app"  // MQTT broker hostname
#define MQTT_PORT 443                       // HTTPS/WSS port
#define MQTT_USE_WSS true                   // Use secure WebSocket
#define MQTT_WS_PATH "/mqtt"                // WebSocket path

// ============================================
// MQTT Credentials (optional)
// ============================================
#define MQTT_USERNAME ""
#define MQTT_PASSWORD ""

// ============================================
// Audio Base URL for MQTT Downloads
// ============================================
// Base URL prepended to relative audio paths from MQTT
// Example: /audio/cheer_up/well_done.mp3 → https://playmat.satitchula.app/audio/cheer_up/well_done.mp3
#define MQTT_AUDIO_BASE_URL "https://playmat.satitchula.app"

// ============================================
// Device Configuration
// ============================================
// DEVICE_NAME can be set via PlatformIO build flag (-DDEVICE_NAME="node_x")
// or defaults to "node_1" if not specified
#ifndef DEVICE_NAME
#define DEVICE_NAME "node_1"       // Default device ID for MQTT topics
#endif

// ============================================
// MQTT Topic Configuration
// ============================================
#define TOPIC_CMD_PREFIX "playmat/cmd"
#define TOPIC_STATUS_PREFIX "playmat/status"

// ============================================
// Hardware Pin Configuration
// ============================================
#define I2S_DOUT 2
#define I2S_BCLK 18
#define I2S_LRC 17

#define CONFIG_PIN 20
#define TRIGGER_PIN 9
#define LED_PIN 26

// ============================================
// Audio Configuration
// ============================================
#define DEFAULT_VOLUME 100

#endif // CONFIG_H
