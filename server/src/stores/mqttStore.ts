import { create } from 'zustand';

interface MQTTState {
  client: any | null; // Paho MQTT Client
  connected: boolean;
  reconnecting: boolean;
  lastMessage: { topic: string; payload: string } | null;

  // Actions
  setClient: (client: any) => void;
  setConnected: (connected: boolean) => void;
  setReconnecting: (reconnecting: boolean) => void;
  setLastMessage: (topic: string, payload: string) => void;
  disconnect: () => void;
}

export const useMQTTStore = create<MQTTState>()((set, get) => ({
  client: null,
  connected: false,
  reconnecting: false,
  lastMessage: null,

  setClient: (client) => set({ client }),

  setConnected: (connected) => set({ connected }),

  setReconnecting: (reconnecting) => set({ reconnecting }),

  setLastMessage: (topic, payload) =>
    set({ lastMessage: { topic, payload } }),

  disconnect: () => {
    const { client } = get();
    if (client && client.isConnected()) {
      client.disconnect();
    }
    set({ client: null, connected: false });
  },
}));
