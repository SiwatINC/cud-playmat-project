'use client';

import { useAudioStore } from '@/stores/audioStore';
import { cn } from '@/lib/utils';

export default function AudioToggleButton() {
  const { enabled, setEnabled } = useAudioStore();

  return (
    <button
      onClick={() => setEnabled(!enabled)}
      className={cn(
        'relative w-12 h-12 rounded-full',
        'flex items-center justify-center',
        'transition-all duration-300 ease-out',
        'hover:scale-110 active:scale-95',
        enabled
          ? 'bg-white/30 text-white shadow-glow'
          : 'bg-white/10 text-white/60 hover:bg-white/20'
      )}
      title={enabled ? 'Mute web audio' : 'Enable web audio'}
    >
      {/* Speaker icon */}
      <span className={cn(
        'text-2xl transition-transform duration-200',
        enabled && 'animate-bounce-gentle'
      )}>
        {enabled ? '🔊' : '🔇'}
      </span>

      {/* Pulsing indicator when audio enabled */}
      {enabled && (
        <span className={cn(
          'absolute -top-0.5 -right-0.5',
          'w-3.5 h-3.5 rounded-full',
          'bg-green-400 border-2 border-white/50',
          'animate-pulse'
        )} />
      )}

      {/* Sound waves when enabled */}
      {enabled && (
        <div className="absolute inset-0 pointer-events-none">
          <span className={cn(
            'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
            'w-full h-full rounded-full',
            'border-2 border-white/30',
            'animate-ping opacity-75'
          )} />
        </div>
      )}
    </button>
  );
}
