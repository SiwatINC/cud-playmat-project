# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

PlaymatProject is an IoT-based interactive sound playback system consisting of:
- **ESP32 firmware** (`esp32/main/`) - Embedded devices that play audio files via I2S when triggered by physical buttons
- **Bun backend** (`backend/`) - API server for device state management and MQTT command proxy
- **Web control panel** (`website/`) - Browser-based dashboard for managing multiple ESP32 "boards" remotely
- **EMQX** - MQTT broker with WebSocket support (via Docker)

## Architecture

```
┌─────────────┐     MQTT/WS      ┌─────────────┐     MQTT      ┌─────────────┐
│   Website   │◄────────────────►│    EMQX     │◄─────────────►│   ESP32     │
│  (Browser)  │                  │   Broker    │               │  Devices    │
└──────┬──────┘                  └─────────────┘               └─────────────┘
       │ HTTP/REST                      ▲
       ▼                                │ MQTT
┌─────────────┐                         │
│  Backend    │─────────────────────────┘
│   (Bun)     │
└─────────────┘
```

### Docker Services (`docker-compose.yml`)
- **emqx** - MQTT broker (ports: 1883 TCP, 8083 WebSocket, 18083 Dashboard)
- **backend** - Bun API server (port: 3000)
- **website** - Nginx static server (port: 8080)

### ESP32 Firmware (`esp32/main/`)
- Uses FreeRTOS with two tasks: `ButtonTask` (handles audio/GPIO) and `WifiTask` (handles MQTT)
- Audio files stored in SPIFFS as `slot0.mp3`, `slot1.mp3`, etc.
- WiFi configuration via WiFiManager captive portal (hold CONFIG_PIN LOW on boot)
- Configuration in `config.h` (MQTT broker, device name, pin assignments)
- MQTT via `MQTTHandler` class using espMqttClient library

### Bun Backend (`backend/`)
- Elysia HTTP framework with CORS
- MQTT client using mqtt.js library
- Shadow storage (device state) in `data/shadow.json`
- Device status tracking via MQTT heartbeats

### Web Frontend (`website/`)
- Vanilla JavaScript with ES modules, no build system
- Entry point: `index.html` → `index.js`
- Configuration in `module/config.js` (broker URL, API URL, topics)
- Device list in `module/constant.js` (musicList, sheetList)

## MQTT Topic Structure

**Commands (to device):** `playmat/cmd/{device_id}/{command}`
- `playmat/cmd/node_1/play` - Play sound from slot (payload: slot number)
- `playmat/cmd/node_1/download/0` - Download MP3 to slot (payload: URL)
- `playmat/cmd/node_1/vol` - Set volume (payload: 0-100)
- `playmat/cmd/node_1/select` - Select active slot
- `playmat/cmd/node_1/setalert`, `notWaitMusic`, `disableButton` - Mode flags
- `playmat/cmd/node_1/formatSPIFF`, `delSPIFF`, `showFiles` - Storage management

**Status (from device):** `playmat/status/{device_id}/{event}`
- `playmat/status/node_1/deviceStart` - Device boot notification
- `playmat/status/node_1/feedBackState` - Operation status (0=start, 1=finish, 2=fail)
- `playmat/status/node_1/gotPush` - Button press events
- `playmat/status/node_1/musicStart`, `musicEnd` - Playback state

## Backend API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/v1/devices/:id/command` | Send command to device via MQTT |
| GET | `/api/v1/devices/:id/status` | Get device online status |
| GET | `/api/v1/devices/status` | Get all device statuses |
| GET | `/api/v1/shadow` | Get all device states |
| POST | `/api/v1/shadow` | Update all device states |

## Development

### Running with Docker
```bash
docker compose up -d          # Start all services
docker compose logs -f        # View logs
docker compose down           # Stop all services
```

Access points:
- Website: http://localhost:8080
- Backend API: http://localhost:3000
- EMQX Dashboard: http://localhost:18083 (admin/public)

### ESP32
Open `esp32/main/main.ino` in Arduino IDE or PlatformIO. Required libraries:
- WiFiManager
- espMqttClient
- ESP8266Audio (Audio library)
- SPIFFS/FS

Update `config.h` with your MQTT broker IP before flashing.

### Backend (without Docker)
```bash
cd backend
bun install
bun run dev
```

### Website (without Docker)
Serve static files from `website/` directory or open `index.html` directly.
Update `module/config.js` with correct broker and API URLs.
