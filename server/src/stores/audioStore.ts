import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AudioState {
  // Settings
  enabled: boolean;
  volume: number; // 0-100

  // Playback state
  currentlyPlaying: string | null; // deviceId

  // Actions
  setEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  playAudio: (deviceId: string, audioUrl: string) => void;
  stopAudio: () => void;
}

// Store audio element outside of Zustand to avoid serialization issues
let audioElement: HTMLAudioElement | null = null;

export const useAudioStore = create<AudioState>()(
  persist(
    (set, get) => ({
      enabled: false, // Off by default per requirements
      volume: 50,
      currentlyPlaying: null,

      setEnabled: (enabled) => {
        set({ enabled });
        if (!enabled) {
          get().stopAudio();
        }
      },

      setVolume: (volume) => {
        if (audioElement) {
          audioElement.volume = volume / 100;
        }
        set({ volume });
      },

      playAudio: (deviceId, audioUrl) => {
        const { enabled, volume } = get();
        if (!enabled) return;

        // Stop any currently playing audio
        if (audioElement) {
          audioElement.pause();
          audioElement.currentTime = 0;
        }

        // Create new audio element
        audioElement = new Audio(audioUrl);
        audioElement.volume = volume / 100;

        audioElement.play().catch((error) => {
          console.error('Failed to play audio:', error);
          set({ currentlyPlaying: null });
        });

        audioElement.onended = () => {
          set({ currentlyPlaying: null });
          audioElement = null;
        };

        audioElement.onerror = () => {
          console.error('Audio playback error');
          set({ currentlyPlaying: null });
          audioElement = null;
        };

        set({ currentlyPlaying: deviceId });
      },

      stopAudio: () => {
        if (audioElement) {
          audioElement.pause();
          audioElement.currentTime = 0;
          audioElement = null;
        }
        set({ currentlyPlaying: null });
      },
    }),
    {
      name: 'audio-settings',
      partialize: (state) => ({
        enabled: state.enabled,
        volume: state.volume,
      }),
    }
  )
);
