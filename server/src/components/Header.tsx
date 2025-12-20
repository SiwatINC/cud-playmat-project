'use client';

import Image from 'next/image';
import { useMQTTStore } from '@/stores/mqttStore';
import { useSettingsStore } from '@/stores/settingsStore';
import AudioToggleButton from './AudioToggleButton';
import { cn } from '@/lib/utils';

export default function Header() {
  const { connected, reconnecting } = useMQTTStore();
  const { toggleSettings } = useSettingsStore();

  return (
    <header className="relative mb-8 overflow-hidden">
      {/* Background with gradient */}
      <div className="gradient-header rounded-3xl shadow-lg relative">
        {/* Floating decorative elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Puzzle piece decorations */}
          <div className="absolute top-4 left-8 text-4xl opacity-20 animate-float">
            🧩
          </div>
          <div
            className="absolute top-12 right-16 text-3xl opacity-15 animate-float"
            style={{ animationDelay: '1s' }}
          >
            🎵
          </div>
          <div
            className="absolute bottom-4 left-1/4 text-2xl opacity-20 animate-float"
            style={{ animationDelay: '2s' }}
          >
            ⭐
          </div>
          <div
            className="absolute bottom-8 right-1/3 text-3xl opacity-15 animate-float"
            style={{ animationDelay: '0.5s' }}
          >
            🎶
          </div>
        </div>

        {/* Main header content */}
        <div className="relative z-10 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Left side - Logo and title */}
            <div className="flex items-center gap-4 sm:gap-6">
              {/* Animated logo container */}
              <div className={cn(
                'relative w-16 h-16 sm:w-20 sm:h-20',
                'bg-white/20 rounded-2xl backdrop-blur-sm',
                'flex items-center justify-center',
                'shadow-lg',
                'transition-transform duration-300',
                'hover:scale-110 hover:rotate-3'
              )}>
                <Image
                  src="/res/logo.png"
                  alt="Playmat Logo"
                  width={64}
                  height={64}
                  className="w-12 h-12 sm:w-16 sm:h-16 object-contain drop-shadow-md"
                />
                {/* Sparkle effect on hover */}
                <span className="absolute -top-1 -right-1 text-lg animate-pulse">
                  ✨
                </span>
              </div>

              {/* Title section */}
              <div className="text-center sm:text-left">
                <h1 className="text-2xl sm:text-4xl font-extrabold text-white drop-shadow-md">
                  Playmat Control
                </h1>
                <p className="text-white/80 text-sm sm:text-base mt-1">
                  Interactive Sound Puzzle Boards
                </p>
              </div>
            </div>

            {/* Right side - Controls */}
            <div className="flex items-center gap-3 sm:gap-4">
              {/* Connection status pill */}
              <div className={cn(
                'flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full',
                'backdrop-blur-sm transition-all duration-300',
                connected
                  ? 'bg-green-500/30 text-white'
                  : reconnecting
                    ? 'bg-yellow-500/30 text-white animate-pulse'
                    : 'bg-red-500/30 text-white'
              )}>
                <div className={cn(
                  'w-2.5 h-2.5 rounded-full',
                  connected
                    ? 'bg-green-400'
                    : reconnecting
                      ? 'bg-yellow-400 animate-pulse'
                      : 'bg-red-400'
                )} />
                <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
                  {connected
                    ? 'Connected'
                    : reconnecting
                      ? 'Connecting...'
                      : 'Offline'}
                </span>
              </div>

              {/* Audio toggle */}
              <AudioToggleButton />

              {/* Settings button */}
              <button
                onClick={toggleSettings}
                className={cn(
                  'w-12 h-12 rounded-full',
                  'bg-white/10 hover:bg-white/20',
                  'flex items-center justify-center',
                  'transition-all duration-300',
                  'hover:scale-110 hover:rotate-90 active:scale-95',
                  'text-white text-xl'
                )}
                title="Settings"
              >
                ⚙️
              </button>
            </div>
          </div>
        </div>

        {/* Animated bottom wave decoration */}
        <div className="absolute bottom-0 left-0 right-0 h-4 overflow-hidden">
          <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white/10 to-transparent" />
        </div>
      </div>
    </header>
  );
}
