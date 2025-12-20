export interface CommandRequest {
  command: string;
  payload: string;
}

export interface CommandResponse {
  success: boolean;
  message?: string;
}

export interface DeviceStatusResponse {
  online: boolean;
  lastSeen?: number;
}

export interface ShadowResponse {
  data: Record<string, any>;
}

export class APIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: unknown
  ) {
    super(message);
    this.name = 'APIError';
  }
}
