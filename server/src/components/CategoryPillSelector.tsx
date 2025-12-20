'use client';

import { MusicCategory } from '@/types/music';
import { musicList } from '@/constants/musicList';
import { categoryIcons } from '@/constants/sheetList';
import { cn } from '@/lib/utils';

interface CategoryPillSelectorProps {
  deviceId: string;
  value: string;
  disabled?: boolean;
  onChange: (category: string) => void;
}

const categoryColors: Record<string, string> = {
  'Warning sound': 'bg-amber-100 text-amber-800 ring-amber-400',
  'Cheer up': 'bg-pink-100 text-pink-800 ring-pink-400',
  'music note do-si': 'bg-purple-100 text-purple-800 ring-purple-400',
  'Answer sound': 'bg-blue-100 text-blue-800 ring-blue-400',
  'Nature sound': 'bg-green-100 text-green-800 ring-green-400',
  'Greeting sound': 'bg-cyan-100 text-cyan-800 ring-cyan-400',
  'Number sound': 'bg-indigo-100 text-indigo-800 ring-indigo-400',
  'Song': 'bg-rose-100 text-rose-800 ring-rose-400',
  'Other sound': 'bg-slate-100 text-slate-800 ring-slate-400',
  'Special day sound': 'bg-orange-100 text-orange-800 ring-orange-400',
  'Relaxing song': 'bg-teal-100 text-teal-800 ring-teal-400',
};

export default function CategoryPillSelector({
  deviceId,
  value,
  disabled = false,
  onChange,
}: CategoryPillSelectorProps) {
  const categories = Object.keys(musicList) as MusicCategory[];

  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((category) => {
        const isSelected = category === value;
        const icon = categoryIcons[category] || '🎵';
        const colorClass = categoryColors[category] || 'bg-gray-100 text-gray-800 ring-gray-400';

        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(category)}
            disabled={disabled}
            className={cn(
              'pill-button flex items-center gap-1.5',
              colorClass,
              isSelected && 'selected ring-2 ring-offset-1 scale-105',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            <span className="text-base">{icon}</span>
            <span className="text-xs sm:text-sm truncate max-w-[100px] sm:max-w-none">
              {category}
            </span>
          </button>
        );
      })}
    </div>
  );
}
