export type DeviceStatus =
  | 'CLOSED'            // Offline
  | 'ACTIVE'            // Online, idle
  | 'DOWNLOADING'       // Fetching audio file
  | 'DOWNLOAD FAILED'   // Download error
  | 'PLAYING'           // Playing audio
  | 'STATUS';           // Unknown state

export interface BoardConfig {
  deviceId: string;       // MQTT identifier (node_r, node_j, etc.)
  name: string;           // Display name (Board R, Board J, etc.)
  category: string;       // Current music category
  music: string;          // Current music track
  volume: number;         // 0-100
  logoPath: string;       // /res/letter/r.png
  color: string;          // Hex color for header
  colorGradient: string;  // CSS gradient for playful styling
  status: DeviceStatus;
}

export interface DeviceData {
  category: string;
  music: string;
  volume: number;
}

// Backend shadow data format (with typo for compatibility)
export interface ShadowData {
  music: string;
  vol: string;          // Note: Backend uses string
  catagory: string;     // Note: Typo in original (keep for compatibility)
}
