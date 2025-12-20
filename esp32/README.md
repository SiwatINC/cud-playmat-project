# ESP32 Playmat Firmware (PlatformIO)

This is the ESP32 firmware for the Playmat project, built with PlatformIO.

## Hardware Requirements

- ESP32 DevKit or similar board
- I2S audio DAC (e.g., MAX98357A)
- Push button (trigger)
- LED indicator
- Optional: Config button for WiFi setup

## Pin Configuration

Default pins (can be changed in `src/config.h`):

| Function | Pin |
|----------|-----|
| I2S DOUT | GPIO 2 |
| I2S BCLK | GPIO 18 |
| I2S LRC | GPIO 17 |
| Trigger Button | GPIO 9 |
| LED | GPIO 26 |
| Config Button | GPIO 20 |

## Configuration

### Option 1: Serial Configuration (Recommended for Factory Programming)

Configure WiFi credentials via USB serial **without reflashing firmware**:

```bash
# Install Python dependencies
pip install -r ../requirements.txt

# Configure WiFi (auto-detects serial port)
python ../tools/serial_config.py --wifi-ssid "YourWiFi" --wifi-pass "password"

# Interactive menu mode
python ../tools/serial_config.py
```

**Factory Programming Workflow:**
1. Flash firmware once: `pio run -e node_r --target upload`
2. Configure each device via serial: `python ../tools/serial_config.py --wifi-ssid "CustomerWiFi" --wifi-pass "secret"`
3. Ship pre-configured devices to customer

**Benefits:**
- No need to edit config.h and reflash for each device
- Configure bulk orders quickly
- Credentials saved to ESP32 NVS (survives reboots)
- Captive portal still available for customer reconfiguration

### Option 2: Edit config.h (Traditional Method)

Before building, update `src/config.h`:

1. **MQTT_HOST** - Set to your EMQX server IP address
2. **DEVICE_NAME** - Unique identifier for this device (e.g., "node_1", "node_r")

```cpp
#define MQTT_HOST "192.168.1.100"  // Change to your EMQX IP
#define DEVICE_NAME "node_1"       // Change to unique device ID
```

## Building and Uploading

### Using PlatformIO CLI

```bash
# Build the firmware
pio run

# Upload to ESP32
pio run --target upload

# Monitor serial output
pio device monitor

# Build, upload, and monitor
pio run --target upload && pio device monitor
```

### Using VS Code with PlatformIO Extension

1. Open this folder in VS Code
2. PlatformIO will automatically detect the project
3. Use the PlatformIO toolbar:
   - ✓ Build
   - → Upload
   - 🔌 Serial Monitor

### Upload Port Configuration

If the default port doesn't work, edit `platformio.ini` and uncomment/modify:

```ini
upload_port = /dev/ttyUSB0  ; Linux/Mac
; upload_port = COM3       ; Windows
```

## First-Time Setup

1. Flash the firmware to ESP32
2. On first boot, it creates a WiFi access point named after DEVICE_NAME
3. Connect to this AP from your phone/computer
4. Configure WiFi credentials through the captive portal
5. Device will connect to your WiFi and then to MQTT broker

## Factory Reset

To reconfigure WiFi:
1. Hold the CONFIG_PIN button during power-up
2. WiFi config portal will restart

## Libraries Used

- **espMqttClient** - MQTT client with WebSocket support
- **WiFiManager** - WiFi configuration portal
- **ESP32-audioI2S** - I2S audio playback
- **ArduinoJson** - JSON parsing

## Serial Commands

The device accepts JSON commands via USB serial (9600 baud) for configuration and debugging:

**Available Commands:**

| Command | JSON Format | Description |
|---------|-------------|-------------|
| Set WiFi | `{"cmd":"wifi","ssid":"MyWiFi","pass":"secret"}` | Configure and connect to WiFi |
| Get WiFi | `{"cmd":"get_wifi"}` | Get current WiFi status and IP |
| Get Status | `{"cmd":"get_status"}` | Get device info, heap, uptime |
| Get Device | `{"cmd":"get_device"}` | Get device name |
| Reset WiFi | `{"cmd":"reset_wifi"}` | Clear saved WiFi credentials |

**Manual Testing (Arduino Serial Monitor):**
1. Connect to device at 9600 baud
2. Send JSON command (with newline)
3. Receive JSON response

**Example:**
```json
// Send
{"cmd":"wifi","ssid":"TestNetwork","pass":"password123"}

// Receive
{"status":"ok","msg":"WiFi configured and connected","data":{"ip":"192.168.1.100","ssid":"TestNetwork"}}
```

## MQTT Topics

**Subscribed (commands):**
- `playmat/cmd/{DEVICE_NAME}/#` - All commands for this device

**Published (status):**
- `playmat/status/{DEVICE_NAME}/deviceStart` - Device online
- `playmat/status/{DEVICE_NAME}/musicStart` - Music started
- `playmat/status/{DEVICE_NAME}/musicEnd` - Music finished
- `playmat/status/{DEVICE_NAME}/gotPush` - Button pressed/released
- `playmat/status/{DEVICE_NAME}/feedBackState` - Operation feedback

## Troubleshooting

### Won't connect to MQTT
- Check MQTT_HOST IP address in config.h
- Verify EMQX is running: `docker compose ps`
- Check ESP32 serial output for error messages

### Audio not working
- Verify I2S DAC wiring
- Check pin configuration in config.h
- Ensure MP3 file is downloaded to SPIFFS

### WiFi issues
- Reset WiFi config by holding CONFIG_PIN on boot
- Check WiFi credentials in captive portal
- Ensure WiFi network is 2.4GHz (ESP32 doesn't support 5GHz)

## Development

Project structure:
```
esp32/
├── platformio.ini       # PlatformIO configuration
├── src/
│   ├── main.cpp         # Main firmware
│   ├── config.h         # Configuration defines
│   ├── MQTTHandler.h/cpp# MQTT handler
│   └── MyDownloader.h/cpp# MP3 downloader
└── main/               # Old Arduino sketch (deprecated)
```

After migrating to PlatformIO, the `main/` folder can be deleted.
