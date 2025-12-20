export type MusicCategory =
  | 'Warning sound'
  | 'Cheer up'
  | 'music note do-si'
  | 'Answer sound'
  | 'Nature sound'
  | 'Greeting sound'
  | 'Number sound'
  | 'Song'
  | 'Other sound'
  | 'Special day sound'
  | 'Relaxing song';

export type MusicList = Record<MusicCategory, Record<string, string>>;

export interface MusicTrack {
  name: string;
  url: string;
  category: MusicCategory;
}
