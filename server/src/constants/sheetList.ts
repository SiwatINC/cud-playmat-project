import { BoardConfig } from '@/types/device';

// Category icons for visual display
export const categoryIcons: Record<string, string> = {
  'Warning sound': '⚠️',
  'Cheer up': '🎉',
  'music note do-si': '🎵',
  'Answer sound': '💬',
  'Nature sound': '🌿',
  'Greeting sound': '👋',
  'Number sound': '🔢',
  'Song': '🎶',
  'Other sound': '🔊',
  'Special day sound': '🎂',
  'Relaxing song': '😌',
};

// Device configuration - deviceId maps to MQTT topic: playmat/cmd/{deviceId}/...
// Colors: E, I, J = Orange | D = Blue | N = Yellow | R = Purple
export const initialBoards: Record<string, Omit<BoardConfig, 'status'>> = {
  "R r": {
    deviceId: "node_r",
    name: "R r",
    category: "Warning sound",
    music: "Be Careful",
    volume: 30,
    logoPath: "/res/letter/r.png",
    color: "#bb99ff",
    colorGradient: "linear-gradient(135deg, #bb99ff 0%, #9966ff 100%)",
  },
  "J j": {
    deviceId: "node_j",
    name: "J j",
    category: "Cheer up",
    music: "Well Done",
    volume: 30,
    logoPath: "/res/letter/j.png",
    color: "#FF9033",
    colorGradient: "linear-gradient(135deg, #FF9033 0%, #ff6600 100%)",
  },
  "D d": {
    deviceId: "node_d",
    name: "D d",
    category: "Warning sound",
    music: "Be Careful",
    volume: 60,
    logoPath: "/res/letter/d.png",
    color: "#66ccff",
    colorGradient: "linear-gradient(135deg, #66ccff 0%, #3399ff 100%)",
  },
  "E e": {
    deviceId: "node_e",
    name: "E e",
    category: "Warning sound",
    music: "Be Careful",
    volume: 30,
    logoPath: "/res/letter/e.png",
    color: "#FF9033",
    colorGradient: "linear-gradient(135deg, #FF9033 0%, #ff6600 100%)",
  },
  "I i": {
    deviceId: "node_i",
    name: "I i",
    category: "Warning sound",
    music: "Be Careful",
    volume: 30,
    logoPath: "/res/letter/i.png",
    color: "#FF9033",
    colorGradient: "linear-gradient(135deg, #FF9033 0%, #ff6600 100%)",
  },
  "N n": {
    deviceId: "node_n",
    name: "N n",
    category: "Warning sound",
    music: "Be Careful",
    volume: 30,
    logoPath: "/res/letter/n.png",
    color: "#f59e0b",
    colorGradient: "linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)",
  },
};

// Helper to get device ID from board name
export const getDeviceId = (boardName: string): string | undefined => {
  return initialBoards[boardName]?.deviceId;
};

// Helper to get board name from device ID
export const getBoardName = (deviceId: string): string | undefined => {
  return Object.entries(initialBoards).find(
    ([_, config]) => config.deviceId === deviceId
  )?.[0];
};
