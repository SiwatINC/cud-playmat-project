'use client';

import { useSettingsStore } from '@/stores/settingsStore';
import { useAudioStore } from '@/stores/audioStore';
import { cn } from '@/lib/utils';

export default function SettingsPanel() {
  const { isSettingsOpen, closeSettings, showAnimations, setShowAnimations } = useSettingsStore();
  const { enabled: audioEnabled, setEnabled: setAudioEnabled, volume, setVolume } = useAudioStore();

  if (!isSettingsOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 bg-black/30 backdrop-blur-sm z-40',
          'transition-opacity duration-300',
          isSettingsOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={closeSettings}
      />

      {/* Settings panel */}
      <div
        className={cn(
          'fixed inset-y-0 right-0 w-full sm:w-96 z-50',
          'bg-white/95 backdrop-blur-lg shadow-2xl',
          'transform transition-transform duration-300 ease-out',
          isSettingsOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* Header */}
        <div className="gradient-header p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <span className="text-3xl">⚙️</span>
              Settings
            </h2>
            <button
              onClick={closeSettings}
              className={cn(
                'w-10 h-10 rounded-full bg-white/20',
                'flex items-center justify-center',
                'text-white text-xl',
                'hover:bg-white/30 hover:scale-110 hover:rotate-90',
                'transition-all duration-300'
              )}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8 overflow-y-auto h-[calc(100%-100px)]">
          {/* Audio Section */}
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-bold text-gray-800">
              <span className="text-xl">🔊</span>
              Web Audio Playback
            </h3>
            <p className="text-sm text-gray-600">
              Play sounds in your browser when boards are stepped on
            </p>

            {/* Audio toggle */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-700">Enable web audio</span>
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={cn(
                  'relative w-14 h-8 rounded-full transition-all duration-300',
                  audioEnabled
                    ? 'bg-gradient-to-r from-green-400 to-green-500'
                    : 'bg-gray-300'
                )}
              >
                <span
                  className={cn(
                    'absolute top-1 w-6 h-6 rounded-full bg-white shadow-md',
                    'transition-all duration-300',
                    audioEnabled ? 'left-7' : 'left-1'
                  )}
                />
              </button>
            </div>

            {/* Volume control (only shown when audio enabled) */}
            {audioEnabled && (
              <div className="p-4 bg-gray-50 rounded-xl space-y-3 animate-fade-in-up">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-700">Browser volume</span>
                  <span className="text-2xl">
                    {volume === 0 ? '🔇' : volume < 50 ? '🔉' : '🔊'}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(parseInt(e.target.value))}
                  className="w-full h-2"
                />
                <div className="text-center text-sm text-gray-500">
                  {volume}%
                </div>
              </div>
            )}
          </section>

          {/* Display Section */}
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-bold text-gray-800">
              <span className="text-xl">✨</span>
              Display Options
            </h3>

            {/* Animations toggle */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <span className="font-medium text-gray-700 block">Animations</span>
                <span className="text-xs text-gray-500">Playful effects and transitions</span>
              </div>
              <button
                onClick={() => setShowAnimations(!showAnimations)}
                className={cn(
                  'relative w-14 h-8 rounded-full transition-all duration-300',
                  showAnimations
                    ? 'bg-gradient-to-r from-purple-400 to-purple-500'
                    : 'bg-gray-300'
                )}
              >
                <span
                  className={cn(
                    'absolute top-1 w-6 h-6 rounded-full bg-white shadow-md',
                    'transition-all duration-300',
                    showAnimations ? 'left-7' : 'left-1'
                  )}
                />
              </button>
            </div>
          </section>

          {/* About Section */}
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-bold text-gray-800">
              <span className="text-xl">ℹ️</span>
              About
            </h3>
            <div className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl">
              <div className="flex items-center gap-4">
                <div className="text-4xl">🧩</div>
                <div>
                  <h4 className="font-bold text-gray-800">Playmat Control Panel</h4>
                  <p className="text-sm text-gray-600">Interactive Sound Puzzle Boards</p>
                  <p className="text-xs text-gray-400 mt-1">Version 1.0</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
