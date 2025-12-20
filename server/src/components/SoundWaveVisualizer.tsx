'use client';

import { cn } from '@/lib/utils';

interface SoundWaveVisualizerProps {
  className?: string;
}

export default function SoundWaveVisualizer({ className }: SoundWaveVisualizerProps) {
  return (
    <div className={cn('flex items-end justify-center gap-1 h-6', className)}>
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="sound-wave-bar"
          style={{
            height: '100%',
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
    </div>
  );
}
