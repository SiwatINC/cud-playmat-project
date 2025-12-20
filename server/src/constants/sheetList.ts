import { BoardConfig } from '@/types/device';

// Device configuration - deviceId maps to MQTT topic: playmat/cmd/{deviceId}/...
export const initialBoards: Record<string, Omit<BoardConfig, 'status'>> = {
  "Board R": {
    deviceId: "node_r",
    name: "Board R",
    category: "Warning sound",
    music: "Be careful",
    volume: 30,
    logoPath: "/res/letter/r.png",
    color: "#bb99ff",
  },
  "Board J": {
    deviceId: "node_j",
    name: "Board J",
    category: "Cheer up",
    music: "well done",
    volume: 30,
    logoPath: "/res/letter/j.png",
    color: "#FF9033",
  },
  "Board D": {
    deviceId: "node_d",
    name: "Board D",
    category: "Warning sound",
    music: "Be careful",
    volume: 60,
    logoPath: "/res/letter/d.png",
    color: "#66ccff",
  },
  "Board E": {
    deviceId: "node_e",
    name: "Board E",
    category: "Warning sound",
    music: "Be careful",
    volume: 30,
    logoPath: "/res/letter/e.png",
    color: "#ff99cc",
  },
  "Board I": {
    deviceId: "node_i",
    name: "Board I",
    category: "Warning sound",
    music: "Be careful",
    volume: 30,
    logoPath: "/res/letter/i.png",
    color: "#FF9033",
  },
  "Board N": {
    deviceId: "node_n",
    name: "Board N",
    category: "Warning sound",
    music: "Be careful",
    volume: 30,
    logoPath: "/res/letter/n.png",
    color: "#ffff33",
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
