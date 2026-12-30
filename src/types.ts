export type ActiveApp =
  | null
  | 'prayer'
  | 'phone'
  | 'sms'
  | 'whatsapp'
  | 'instagram'
  | 'camera'
  | 'gallery'
  | 'music'
  | 'calendar'
  | 'settings'
  | 'calculator'
  | 'timer'
  | 'flashlight'
  | 'apk-guide';

export type ClockAccent = 'sky' | 'emerald' | 'amber' | 'rose' | 'white';

export interface LauncherSettings {
  liteMode: boolean;
  depthEffect: boolean;
  autoCutout: boolean;
  clockAccent: ClockAccent;
  city: string;
  country: string;
  prayerMethod: number;
  instagramHandle: string;
  whatsappDefaultNumber: string;
  wallpaperId: string | null; // null = default family illustration
  userName: string;
}

export interface PrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PrayerScheduleData {
  dateKey: string; // YYYY-MM-DD
  city: string;
  method: number;
  timings: PrayerTimings;
  hijriDate: string;
  gregorianLabel: string;
  source: 'api' | 'fallback';
  fetchedAt: number;
}

export interface NextPrayerInfo {
  key: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
  label: string;
  time: string;
  secondsLeft: number;
  countdownText: string;
  shortCountdown: string;
  isTomorrow: boolean;
}

export interface QuickContact {
  id: string;
  name: string;
  role: string;
  phone: string;
}

export interface AgendaItem {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  title: string;
  category: 'keluarga' | 'kerja' | 'ibadah' | 'pribadi';
  done: boolean;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  dataUrl: string;
  createdAt: number;
  source: 'default' | 'camera' | 'upload';
}

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  type: 'synth' | 'local';
  synthPreset?: 'subuh' | 'hujan' | 'dzikir' | 'malam';
  blobKey?: string;
}

export interface CustomShortcut {
  id: string;
  label: string;
  url: string;
  color: 'sky' | 'emerald' | 'amber' | 'violet' | 'rose';
}
