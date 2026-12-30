import {NextPrayerInfo, PrayerScheduleData, PrayerTimings} from '../types';
import {loadJson, saveJson} from './storage';

const CACHE_KEY = 'aetheros_prayer_cache_v1';

export const INDONESIAN_CITIES = [
  'Jakarta',
  'Bandung',
  'Surabaya',
  'Yogyakarta',
  'Semarang',
  'Medan',
  'Makassar',
  'Depok',
  'Tangerang',
  'Bekasi',
  'Bogor',
  'Denpasar',
];

export const PRAYER_METHODS = [
  {id: 20, label: 'Kemenag RI (Default)'},
  {id: 11, label: 'Majlis Ugama Islam Singapura'},
  {id: 3, label: 'Muslim World League (MWL)'},
  {id: 5, label: 'Egyptian General Authority'},
  {id: 4, label: 'Umm Al-Qura University, Makkah'},
  {id: 2, label: 'ISNA'},
];

const FALLBACK_TIMINGS_JAKARTA: PrayerTimings = {
  Fajr: '04:22',
  Sunrise: '05:40',
  Dhuhr: '11:58',
  Asr: '15:21',
  Maghrib: '18:10',
  Isha: '19:24',
};

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function cleanTimeString(raw: string): string {
  // Strip timezone suffix like "04:22 (WIB)"
  return raw.split(' ')[0].trim();
}

export function getCachedPrayerSchedule(
  city: string,
  method: number
): PrayerScheduleData | null {
  const cached = loadJson<PrayerScheduleData | null>(CACHE_KEY, null);
  const today = getTodayKey();
  if (
    cached &&
    cached.dateKey === today &&
    cached.city.toLowerCase() === city.toLowerCase() &&
    cached.method === method
  ) {
    return cached;
  }
  return null;
}

export function getFallbackSchedule(city: string, method: number): PrayerScheduleData {
  return {
    dateKey: getTodayKey(),
    city,
    method,
    timings: FALLBACK_TIMINGS_JAKARTA,
    hijriDate: 'Tanggal Hijriyah offline',
    gregorianLabel: new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date()),
    source: 'fallback',
    fetchedAt: Date.now(),
  };
}

export async function fetchPrayerSchedule(
  city: string,
  country: string,
  method: number,
  forceRefresh = false
): Promise<PrayerScheduleData> {
  if (!forceRefresh) {
    const cached = getCachedPrayerSchedule(city, method);
    if (cached && cached.source === 'api') {
      return cached;
    }
  }

  const today = new Date();
  const dd = String(today.getDate()).padStart(2, '0');
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const yyyy = today.getFullYear();

  const url = `https://api.aladhan.com/v1/timingsByCity/${dd}-${mm}-${yyyy}?city=${encodeURIComponent(
    city
  )}&country=${encodeURIComponent(country)}&method=${method}`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(url, {signal: controller.signal});
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const t = json?.data?.timings;
    const h = json?.data?.date?.hijri;

    if (!t?.Fajr || !t?.Dhuhr || !t?.Asr || !t?.Maghrib || !t?.Isha) {
      throw new Error('Data jadwal sholat tidak lengkap');
    }

    const schedule: PrayerScheduleData = {
      dateKey: getTodayKey(today),
      city,
      method,
      timings: {
        Fajr: cleanTimeString(t.Fajr),
        Sunrise: cleanTimeString(t.Sunrise || '05:45'),
        Dhuhr: cleanTimeString(t.Dhuhr),
        Asr: cleanTimeString(t.Asr),
        Maghrib: cleanTimeString(t.Maghrib),
        Isha: cleanTimeString(t.Isha),
      },
      hijriDate: h
        ? `${h.day} ${h.month?.en || ''} ${h.year} H`
        : 'Hijriyah',
      gregorianLabel: new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(today),
      source: 'api',
      fetchedAt: Date.now(),
    };

    saveJson(CACHE_KEY, schedule);
    return schedule;
  } catch {
    const stale = loadJson<PrayerScheduleData | null>(CACHE_KEY, null);
    if (stale && stale.city.toLowerCase() === city.toLowerCase()) {
      return stale;
    }
    return getFallbackSchedule(city, method);
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const PRAYER_LIST_META: Array<{
  key: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
  label: string;
}> = [
  {key: 'Fajr', label: 'Subuh'},
  {key: 'Dhuhr', label: 'Dzuhur'},
  {key: 'Asr', label: 'Ashar'},
  {key: 'Maghrib', label: 'Maghrib'},
  {key: 'Isha', label: 'Isya'},
];

export function computeNextPrayer(
  timings: PrayerTimings,
  now = new Date()
): NextPrayerInfo {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const entries = PRAYER_LIST_META.map((item) => {
    const [hh, mm] = cleanTimeString(timings[item.key]).split(':').map(Number);
    const totalSec = (hh || 0) * 3600 + (mm || 0) * 60;
    return {...item, time: cleanTimeString(timings[item.key]), totalSec};
  });

  let next = entries.find((e) => e.totalSec > nowSec);
  let isTomorrow = false;
  if (!next) {
    next = entries[0];
    isTomorrow = true;
  }

  const secondsLeft = isTomorrow
    ? 86400 - nowSec + next.totalSec
    : next.totalSec - nowSec;

  const h = Math.floor(secondsLeft / 3600);
  const m = Math.floor((secondsLeft % 3600) / 60);
  const s = secondsLeft % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const countdownText = `${pad(h)}:${pad(m)}:${pad(s)}`;
  const shortCountdown = h > 0 ? `${h}j ${m}m` : `${m}m ${s}d`;

  return {
    key: next.key,
    label: next.label,
    time: next.time,
    secondsLeft,
    countdownText,
    shortCountdown,
    isTomorrow,
  };
}
