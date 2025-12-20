import { apiConfig } from '@/constants/config';
import {
  CommandRequest,
  CommandResponse,
  DeviceStatusResponse,
  ShadowResponse,
  APIError,
} from '@/types/api';
import { ShadowData } from '@/types/device';

const API_BASE = apiConfig.baseUrl;

// Send a command to a device via the backend
export const sendCommand = async (
  deviceId: string,
  command: string,
  payload: string
): Promise<CommandResponse> => {
  try {
    const response = await fetch(`${API_BASE}/devices/${deviceId}/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, payload }),
    });

    if (!response.ok) {
      throw new APIError(
        `Failed to send command: ${response.statusText}`,
        response.status
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

// Convenience methods for specific commands
export const sendPlay = (deviceId: string, slot: number) =>
  sendCommand(deviceId, 'play', String(slot));

export const sendChangeVol = (deviceId: string, vol: number) =>
  sendCommand(deviceId, 'vol', String(vol));

export const sendDownload = (deviceId: string, slot: number, url: string) =>
  sendCommand(deviceId, `download/${slot}`, url);

export const sendSelectSlot = (deviceId: string, slot: number) =>
  sendCommand(deviceId, 'select', String(slot));

export const sendSetAlert = (deviceId: string, value: number) =>
  sendCommand(deviceId, 'setalert', String(value));

export const sendNotWaitMusic = (deviceId: string, value: number) =>
  sendCommand(deviceId, 'notWaitMusic', String(value));

export const sendDisableButton = (deviceId: string, value: number) =>
  sendCommand(deviceId, 'disableButton', String(value));

export const sendFormatSPIFF = (deviceId: string) =>
  sendCommand(deviceId, 'formatSPIFF', '1');

export const sendDelSPIFF = (deviceId: string, slot: number) =>
  sendCommand(deviceId, 'delSPIFF', String(slot));

export const sendShowFiles = (deviceId: string) =>
  sendCommand(deviceId, 'showFiles', '1');

// Shadow data (device state persistence)
export const getShadowData = async (): Promise<Record<string, ShadowData>> => {
  try {
    const response = await fetch(`${API_BASE}/shadow`);

    if (!response.ok) {
      throw new APIError(
        `Failed to get shadow data: ${response.statusText}`,
        response.status
      );
    }

    const data = await response.json();
    return data.data || {};
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

export const updateShadowData = async (
  data: Record<string, ShadowData>
): Promise<ShadowResponse> => {
  try {
    const response = await fetch(`${API_BASE}/shadow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
    });

    if (!response.ok) {
      throw new APIError(
        `Failed to update shadow data: ${response.statusText}`,
        response.status
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

export const getDeviceShadow = async (
  deviceId: string
): Promise<ShadowData> => {
  try {
    const response = await fetch(`${API_BASE}/shadow/${deviceId}`);

    if (!response.ok) {
      throw new APIError(
        `Failed to get device shadow: ${response.statusText}`,
        response.status
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

export const updateDeviceShadow = async (
  deviceId: string,
  data: Partial<ShadowData>
): Promise<ShadowResponse> => {
  try {
    const response = await fetch(`${API_BASE}/shadow/${deviceId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
    });

    if (!response.ok) {
      throw new APIError(
        `Failed to update device shadow: ${response.statusText}`,
        response.status
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

// Device status
export const getDeviceStatus = async (
  deviceId: string
): Promise<DeviceStatusResponse> => {
  try {
    const response = await fetch(`${API_BASE}/devices/${deviceId}/status`);

    if (!response.ok) {
      throw new APIError(
        `Failed to get device status: ${response.statusText}`,
        response.status
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

export const getAllDeviceStatuses = async (): Promise<
  Record<string, DeviceStatusResponse>
> => {
  try {
    const response = await fetch(`${API_BASE}/devices/status`);

    if (!response.ok) {
      throw new APIError(
        `Failed to get all device statuses: ${response.statusText}`,
        response.status
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

// Helper to convert DeviceData to ShadowData (handles typo and string conversion)
export const toShadowData = (
  category: string,
  music: string,
  volume: number
): ShadowData => ({
  catagory: category, // Keep typo for backend compatibility
  music,
  vol: String(volume), // Backend expects string
});
