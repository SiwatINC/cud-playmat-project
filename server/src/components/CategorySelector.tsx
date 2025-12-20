'use client';

import { MusicCategory } from '@/types/music';
import { musicList } from '@/constants/musicList';

interface CategorySelectorProps {
  deviceId: string;
  value: string;
  disabled?: boolean;
  onChange: (category: string) => void;
}

export default function CategorySelector({
  deviceId,
  value,
  disabled = false,
  onChange,
}: CategorySelectorProps) {
  const categories = Object.keys(musicList) as MusicCategory[];

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {categories.map((category) => (
        <option key={category} value={category}>
          {category}
        </option>
      ))}
    </select>
  );
}
