#!/usr/bin/env python3
"""
ESP32 Serial Configuration Tool
Factory programming and configuration utility for Playmat devices
"""

import serial
import serial.tools.list_ports
import json
import argparse
import time
import sys


class SerialDevice:
    """Handle serial communication with ESP32"""

    def __init__(self, port, baud=9600, timeout=15):
        """Initialize serial connection"""
        self.port = port
        self.baud = baud
        self.ser = None

        try:
            print(f"📡 Connecting to {port} at {baud} baud...")
            self.ser = serial.Serial(port, baud, timeout=timeout)
            time.sleep(2)  # Wait for ESP32 reset after serial connection

            # Clear any boot messages
            time.sleep(0.5)
            while self.ser.in_waiting:
                self.ser.readline()

            print("✓ Connected\n")
        except serial.SerialException as e:
            print(f"❌ Failed to connect: {e}")
            sys.exit(1)

    def send_command(self, cmd_dict, wait_response=True):
        """Send JSON command and optionally wait for response"""
        if not self.ser or not self.ser.is_open:
            print("❌ Serial port not open")
            return None

        json_str = json.dumps(cmd_dict)
        print(f"📤 Sending: {json_str}")

        self.ser.write((json_str + '\n').encode())
        self.ser.flush()

        if not wait_response:
            return None

        # Wait for JSON response
        start = time.time()
        response_lines = []

        while time.time() - start < 30:  # 30 second timeout
            if self.ser.in_waiting:
                line = self.ser.readline().decode('utf-8', errors='ignore').strip()

                if line:
                    print(f"📥 {line}")
                    response_lines.append(line)

                    # Check if this is our JSON response
                    if line.startswith('{'):
                        try:
                            response = json.loads(line)
                            return response
                        except json.JSONDecodeError:
                            pass

        print("⏱️  Timeout waiting for response")
        return None

    def set_wifi(self, ssid, password=""):
        """Configure WiFi credentials"""
        print(f"\n🔧 Configuring WiFi: {ssid}")
        return self.send_command({
            "cmd": "wifi",
            "ssid": ssid,
            "pass": password
        })

    def get_wifi(self):
        """Get current WiFi status"""
        return self.send_command({"cmd": "get_wifi"})

    def get_status(self):
        """Get full device status"""
        return self.send_command({"cmd": "get_status"})

    def get_device(self):
        """Get device name"""
        return self.send_command({"cmd": "get_device"})

    def reset_wifi(self):
        """Clear WiFi credentials"""
        return self.send_command({"cmd": "reset_wifi"})

    def close(self):
        """Close serial connection"""
        if self.ser and self.ser.is_open:
            self.ser.close()


def find_esp32_port():
    """Auto-detect ESP32 USB port"""
    ports = serial.tools.list_ports.comports()

    if not ports:
        print("❌ No serial ports found!")
        return None

    # Try to find ESP32 by common USB-to-serial chip descriptions
    esp32_keywords = ['CP210', 'CH340', 'USB SERIAL', 'UART', 'USB-SERIAL']

    for port in ports:
        desc_upper = port.description.upper()
        if any(keyword in desc_upper for keyword in esp32_keywords):
            print(f"✓ Auto-detected ESP32 on {port.device}")
            return port.device

    # If not found, show all ports and let user choose
    print("\n📋 Available serial ports:")
    for i, port in enumerate(ports):
        print(f"  {i}: {port.device} - {port.description}")

    try:
        choice = input("\nSelect port number (or Enter to cancel): ").strip()
        if not choice:
            return None
        choice = int(choice)
        if 0 <= choice < len(ports):
            return ports[choice].device
        else:
            print("❌ Invalid selection")
            return None
    except (ValueError, KeyboardInterrupt):
        return None


class ConfigMenu:
    """Interactive configuration menu"""

    def __init__(self, device):
        self.device = device

    def run(self):
        """Run interactive menu"""
        while True:
            print("\n" + "="*50)
            print("  ESP32 Playmat Configuration Menu")
            print("="*50)
            print("1. Set WiFi credentials")
            print("2. View WiFi status")
            print("3. View device status")
            print("4. Get device name")
            print("5. Reset WiFi configuration")
            print("6. Exit")
            print("="*50)

            choice = input("\nSelect option (1-6): ").strip()

            if choice == '1':
                self.set_wifi()
            elif choice == '2':
                self.view_wifi()
            elif choice == '3':
                self.view_status()
            elif choice == '4':
                self.view_device()
            elif choice == '5':
                self.reset_wifi()
            elif choice == '6':
                print("\n👋 Goodbye!")
                break
            else:
                print("❌ Invalid option")

    def set_wifi(self):
        """Set WiFi credentials"""
        print("\n📡 WiFi Configuration")
        ssid = input("Enter WiFi SSID: ").strip()
        if not ssid:
            print("❌ SSID cannot be empty")
            return

        password = input("Enter WiFi Password (or Enter for open network): ").strip()

        response = self.device.set_wifi(ssid, password)
        if response and response.get('status') == 'ok':
            print(f"\n✅ {response.get('msg')}")
            if 'data' in response and 'ip' in response['data']:
                print(f"   IP Address: {response['data']['ip']}")
        else:
            msg = response.get('msg') if response else 'No response'
            print(f"\n❌ Failed: {msg}")

    def view_wifi(self):
        """View WiFi status"""
        response = self.device.get_wifi()
        if response and response.get('status') == 'ok':
            data = response.get('data', {})
            print("\n📡 WiFi Status:")
            print(f"  SSID: {data.get('ssid', 'N/A')}")
            print(f"  Connected: {data.get('connected', False)}")
            if data.get('connected'):
                print(f"  IP Address: {data.get('ip', 'N/A')}")
                print(f"  Signal Strength: {data.get('rssi', 'N/A')} dBm")
        else:
            print("❌ Failed to get WiFi status")

    def view_status(self):
        """View device status"""
        response = self.device.get_status()
        if response and response.get('status') == 'ok':
            data = response.get('data', {})
            print("\n📊 Device Status:")
            print(f"  Device Name: {data.get('device', 'N/A')}")
            print(f"  WiFi Connected: {data.get('wifi_connected', False)}")
            if data.get('wifi_connected'):
                print(f"  IP Address: {data.get('ip', 'N/A')}")
                print(f"  SSID: {data.get('ssid', 'N/A')}")
            print(f"  Free Heap: {data.get('free_heap', 'N/A')} bytes")
            print(f"  Uptime: {data.get('uptime', 'N/A')} seconds")
        else:
            print("❌ Failed to get device status")

    def view_device(self):
        """View device name"""
        response = self.device.get_device()
        if response and response.get('status') == 'ok':
            data = response.get('data', {})
            print(f"\n📱 Device Name: {data.get('device', 'N/A')}")
        else:
            print("❌ Failed to get device name")

    def reset_wifi(self):
        """Reset WiFi configuration"""
        confirm = input("\n⚠️  Clear WiFi credentials? (yes/no): ").strip().lower()
        if confirm == 'yes':
            response = self.device.reset_wifi()
            if response and response.get('status') == 'ok':
                print(f"\n✅ {response.get('msg')}")
            else:
                print("❌ Failed to reset WiFi")
        else:
            print("Cancelled")


def main():
    parser = argparse.ArgumentParser(
        description='ESP32 Serial Configuration Tool - Factory programming and configuration',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog='''
Examples:
  Interactive menu:
    python serial_config.py
    python serial_config.py --interactive

  Factory programming (auto-detect port):
    python serial_config.py --wifi-ssid "MyWiFi" --wifi-pass "secret123"

  Specify serial port:
    python serial_config.py --port /dev/ttyUSB0 --wifi-ssid "MyWiFi" --wifi-pass "secret"

  Query device:
    python serial_config.py --get-status
    python serial_config.py --get-wifi
    python serial_config.py --get-device

  Reset WiFi:
    python serial_config.py --reset-wifi
        '''
    )

    parser.add_argument('--port', help='Serial port (auto-detect if not specified)')
    parser.add_argument('--baud', type=int, default=9600, help='Baud rate (default: 9600)')
    parser.add_argument('--wifi-ssid', help='WiFi SSID to configure')
    parser.add_argument('--wifi-pass', help='WiFi password (optional for open networks)')
    parser.add_argument('--get-status', action='store_true', help='Get full device status')
    parser.add_argument('--get-wifi', action='store_true', help='Get WiFi status')
    parser.add_argument('--get-device', action='store_true', help='Get device name')
    parser.add_argument('--reset-wifi', action='store_true', help='Clear WiFi credentials')
    parser.add_argument('--interactive', action='store_true', help='Interactive menu mode')

    args = parser.parse_args()

    # Auto-detect or specify port
    port = args.port or find_esp32_port()
    if not port:
        print("❌ No port selected")
        return 1

    # Connect to device
    device = SerialDevice(port, args.baud)

    try:
        # Command-line mode
        if args.wifi_ssid:
            # Factory programming mode
            password = args.wifi_pass if args.wifi_pass else ""
            response = device.set_wifi(args.wifi_ssid, password)

            if response and response.get('status') == 'ok':
                print(f"\n✅ SUCCESS!")
                print(f"   {response.get('msg')}")
                if 'data' in response and 'ip' in response['data']:
                    print(f"   IP Address: {response['data']['ip']}")
                return 0
            else:
                msg = response.get('msg') if response else 'No response from device'
                print(f"\n❌ FAILED: {msg}")
                return 1

        elif args.get_status:
            response = device.get_status()
            if response:
                print(json.dumps(response, indent=2))
                return 0 if response.get('status') == 'ok' else 1
            return 1

        elif args.get_wifi:
            response = device.get_wifi()
            if response:
                print(json.dumps(response, indent=2))
                return 0 if response.get('status') == 'ok' else 1
            return 1

        elif args.get_device:
            response = device.get_device()
            if response:
                print(json.dumps(response, indent=2))
                return 0 if response.get('status') == 'ok' else 1
            return 1

        elif args.reset_wifi:
            response = device.reset_wifi()
            if response and response.get('status') == 'ok':
                print(f"✅ {response.get('msg')}")
                return 0
            else:
                print("❌ Failed to reset WiFi")
                return 1

        else:
            # Interactive mode (default)
            menu = ConfigMenu(device)
            menu.run()
            return 0

    except KeyboardInterrupt:
        print("\n\n⚠️  Interrupted by user")
        return 1

    finally:
        device.close()


if __name__ == '__main__':
    sys.exit(main())
