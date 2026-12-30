import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Phone,
  MessageSquare,
  MessageCircle,
  Instagram,
  Camera,
  Image as ImageIcon,
  Music,
  Calendar,
  Settings,
  Search,
  Lock,
  Calculator,
  Timer,
  Flashlight,
  Play,
  Pause,
  Download,
  Plus,
  Trash2,
  ExternalLink,
  Smartphone,
  Compass,
  Grid2x2,
  LayoutList,
  WifiOff,
  Sliders,
} from 'lucide-react';
import {
  ActiveApp,
  AgendaItem,
  AudioTrack,
  CustomShortcut,
  GalleryPhoto,
  LauncherSettings,
  PrayerScheduleData,
  QuickContact,
} from './types';
import {
  clearCustomWallpaper,
  compressImageFile,
  getCustomWallpaper,
  idbDelete,
  listAudioRecords,
  listGalleryPhotos,
  loadJson,
  saveAudioRecord,
  saveCustomWallpaper,
  saveGalleryPhoto,
  saveJson,
  StoredAudioRecord,
} from './lib/storage';
import {removeUniformBackground} from './lib/cutout';
import {
  computeNextPrayer,
  fetchPrayerSchedule,
  getCachedPrayerSchedule,
  getTodayKey,
  PRAYER_LIST_META,
} from './lib/prayerApi';
import {ambientEngine} from './lib/audioSynth';
import {useOnlineStatus, usePWAInstall} from './hooks/usePWAInstall';
import {LockScreen} from './components/LockScreen';
import {PrayerWidgetTile} from './components/PrayerWidgetTile';
import {
  InstagramModal,
  PhoneModal,
  PrayerDetailModal,
  SmsModal,
  WhatsAppModal,
} from './components/CommModals';
import {
  ApkGuideModal,
  CalculatorModal,
  CalendarModal,
  CameraModal,
  FlashlightModal,
  GalleryModal,
  MusicModal,
  SettingsModal,
  TimerModal,
} from './components/MediaUtilityModals';

const DEFAULT_WALLPAPER_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-30_at_2.20.03_PM_a9b7d963.jpeg';

const SETTINGS_KEY = 'aetheros_settings_v1';
const CONTACTS_KEY = 'aetheros_contacts_v1';
const AGENDA_KEY = 'aetheros_agenda_v1';
const SHORTCUTS_KEY = 'aetheros_shortcuts_v1';

const DEFAULT_SETTINGS: LauncherSettings = {
  liteMode: false,
  depthEffect: true,
  autoCutout: true,
  clockAccent: 'sky',
  city: 'Jakarta',
  country: 'Indonesia',
  prayerMethod: 20,
  instagramHandle: '',
  whatsappDefaultNumber: '',
  wallpaperId: null,
  userName: 'Keluarga',
};

const DEFAULT_CONTACTS: QuickContact[] = [
  {id: 'c1', name: 'Mama', role: 'Istri', phone: '081200000001'},
  {id: 'c2', name: 'Rumah', role: 'Keluarga', phone: '0210000000'},
];

const DEFAULT_AGENDA: AgendaItem[] = [
  {
    id: 'a1',
    date: getTodayKey(),
    time: '07:00',
    title: 'Sarapan bareng keluarga',
    category: 'keluarga',
    done: false,
  },
  {
    id: 'a2',
    date: getTodayKey(),
    time: '19:45',
    title: 'Sholat Isya & waktu bersama anak',
    category: 'ibadah',
    done: false,
  },
];

const SYNTH_TRACKS: AudioTrack[] = [
  {
    id: 'synth-subuh',
    title: 'Fajar Tenang',
    artist: 'Ambient Fokus',
    durationSec: 0,
    type: 'synth',
    synthPreset: 'subuh',
  },
  {
    id: 'synth-hujan',
    title: 'Rintik Hujan Malam',
    artist: 'Suara Alam',
    durationSec: 0,
    type: 'synth',
    synthPreset: 'hujan',
  },
  {
    id: 'synth-dzikir',
    title: 'Teduh Dzikir Pagi',
    artist: 'Harmoni Pelan',
    durationSec: 0,
    type: 'synth',
    synthPreset: 'dzikir',
  },
  {
    id: 'synth-malam',
    title: 'Istirahat Damai',
    artist: 'Nada Rendah',
    durationSec: 0,
    type: 'synth',
    synthPreset: 'malam',
  },
];

const SHORTCUT_COLORS: Record<CustomShortcut['color'], string> = {
  sky: 'from-sky-600/80 to-blue-700/80 border-sky-400/30',
  emerald: 'from-emerald-600/80 to-teal-700/80 border-emerald-400/30',
  amber: 'from-amber-500/85 to-orange-600/85 border-amber-300/30',
  violet: 'from-violet-600/80 to-indigo-700/80 border-violet-400/30',
  rose: 'from-rose-500/85 to-pink-600/85 border-rose-300/30',
};

export default function App() {
  const [settings, setSettings] = useState<LauncherSettings>(() =>
    loadJson(SETTINGS_KEY, DEFAULT_SETTINGS)
  );
  const [isLocked, setIsLocked] = useState(true);
  const [homeTab, setHomeTab] = useState<'home' | 'drawer'>('home');
  const [activeApp, setActiveApp] = useState<ActiveApp>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [now, setNow] = useState(() => new Date());

  // Wallpaper & depth cutout state
  const [rawWallpaper, setRawWallpaper] = useState<string>(DEFAULT_WALLPAPER_URL);
  const [displayWallpaper, setDisplayWallpaper] = useState<string>(DEFAULT_WALLPAPER_URL);
  const [isCutoutReady, setIsCutoutReady] = useState(false);

  // Prayer schedule state
  const [prayerSchedule, setPrayerSchedule] = useState<PrayerScheduleData | null>(() =>
    getCachedPrayerSchedule(settings.city, settings.prayerMethod)
  );
  const [isRefreshingPrayer, setIsRefreshingPrayer] = useState(false);

  // Functional app data
  const [contacts, setContacts] = useState<QuickContact[]>(() =>
    loadJson(CONTACTS_KEY, DEFAULT_CONTACTS)
  );
  const [agenda, setAgenda] = useState<AgendaItem[]>(() =>
    loadJson(AGENDA_KEY, DEFAULT_AGENDA)
  );
  const [shortcuts, setShortcuts] = useState<CustomShortcut[]>(() =>
    loadJson(SHORTCUTS_KEY, [])
  );
  const [newShortcutLabel, setNewShortcutLabel] = useState('');
  const [newShortcutUrl, setNewShortcutUrl] = useState('');

  // Gallery photos
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhoto[]>([
    {
      id: 'default_family',
      title: 'Keluarga Tersayang',
      dataUrl: DEFAULT_WALLPAPER_URL,
      createdAt: 0,
      source: 'default',
    },
  ]);

  // Audio player state
  const [localAudioMap, setLocalAudioMap] = useState<Record<string, StoredAudioRecord>>({});
  const [currentTrackId, setCurrentTrackId] = useState<string>(SYNTH_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Horizontal swipe between Beranda / Aplikasi
  const tabTouchX = useRef<number | null>(null);

  const isOnline = useOnlineStatus();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Tick real-time clock every second
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Persist lightweight JSON state
  useEffect(() => {
    saveJson(SETTINGS_KEY, settings);
  }, [settings]);

  useEffect(() => {
    saveJson(CONTACTS_KEY, contacts);
  }, [contacts]);

  useEffect(() => {
    saveJson(AGENDA_KEY, agenda);
  }, [agenda]);

  useEffect(() => {
    saveJson(SHORTCUTS_KEY, shortcuts);
  }, [shortcuts]);

  // Load saved wallpaper, gallery photos & local audio from IndexedDB
  useEffect(() => {
    let active = true;
    (async () => {
      const savedWp = await getCustomWallpaper();
      if (active && savedWp) {
        setRawWallpaper(savedWp);
      }
      const savedPhotos = await listGalleryPhotos();
      if (active) {
        setGalleryPhotos([
          {
            id: 'default_family',
            title: 'Keluarga Tersayang',
            dataUrl: DEFAULT_WALLPAPER_URL,
            createdAt: 0,
            source: 'default',
          },
          ...savedPhotos,
        ]);
      }
      const savedAudio = await listAudioRecords();
      if (active) {
        const map: Record<string, StoredAudioRecord> = {};
        savedAudio.forEach((rec) => {
          map[rec.id] = rec;
        });
        setLocalAudioMap(map);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Apply non-destructive background cutout for sticker wallpapers
  useEffect(() => {
    let cancelled = false;
    if (!settings.autoCutout) {
      setDisplayWallpaper(rawWallpaper);
      setIsCutoutReady(false);
      return;
    }
    removeUniformBackground(rawWallpaper).then((result) => {
      if (cancelled) return;
      const didCut = result !== rawWallpaper;
      setDisplayWallpaper(result);
      setIsCutoutReady(didCut);
    });
    return () => {
      cancelled = true;
    };
  }, [rawWallpaper, settings.autoCutout]);

  // Load prayer schedule
  const loadPrayer = useCallback(
    async (force = false) => {
      setIsRefreshingPrayer(true);
      const data = await fetchPrayerSchedule(
        settings.city,
        settings.country,
        settings.prayerMethod,
        force
      );
      setPrayerSchedule(data);
      setIsRefreshingPrayer(false);
    },
    [settings.city, settings.country, settings.prayerMethod]
  );

  useEffect(() => {
    loadPrayer(false);
  }, [loadPrayer]);

  // Combine tracks
  const tracks = useMemo<AudioTrack[]>(() => {
    const locals: AudioTrack[] = Object.values(localAudioMap).map((rec) => ({
      id: rec.id,
      title: rec.title,
      artist: rec.artist,
      durationSec: rec.durationSec,
      type: 'local',
      blobKey: rec.id,
    }));
    return [...locals, ...SYNTH_TRACKS];
  }, [localAudioMap]);

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) || tracks[0],
    [tracks, currentTrackId]
  );

  // Sync audio playback engine
  useEffect(() => {
    const el = audioElRef.current;
    if (!isPlaying) {
      ambientEngine.stop();
      if (el) el.pause();
      return;
    }
    if (currentTrack?.type === 'synth' && currentTrack.synthPreset) {
      if (el) el.pause();
      ambientEngine.startPreset(currentTrack.synthPreset, volume);
    } else if (currentTrack?.type === 'local' && localAudioMap[currentTrack.id]) {
      ambientEngine.stop();
      if (el) {
        const targetSrc = localAudioMap[currentTrack.id].dataUrl;
        if (el.src !== targetSrc) {
          el.src = targetSrc;
        }
        el.volume = volume;
        el.play().catch(() => setIsPlaying(false));
      }
    }
  }, [isPlaying, currentTrack, localAudioMap]);

  useEffect(() => {
    ambientEngine.setVolume(volume);
    if (audioElRef.current) audioElRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    return () => {
      ambientEngine.stop();
    };
  }, []);

  const nextPrayer = useMemo(() => {
    if (!prayerSchedule?.timings) return null;
    return computeNextPrayer(prayerSchedule.timings, now);
  }, [prayerSchedule, now]);

  const todayKey = getTodayKey(now);
  const todayAgendaList = useMemo(
    () =>
      agenda
        .filter((i) => i.date === todayKey && !i.done)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [agenda, todayKey]
  );
  const nextAgenda = todayAgendaList[0] || null;

  const updateSettings = (patch: Partial<LauncherSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  };

  const handleUploadWallpaper = async (file: File) => {
    const dataUrl = await compressImageFile(file, 1080, 0.78);
    await saveCustomWallpaper(dataUrl);
    setRawWallpaper(dataUrl);
    updateSettings({wallpaperId: 'custom'});
  };

  const handleResetWallpaper = async () => {
    await clearCustomWallpaper();
    setRawWallpaper(DEFAULT_WALLPAPER_URL);
    updateSettings({wallpaperId: null});
  };

  const handleSetWallpaperFromGallery = async (dataUrl: string) => {
    await saveCustomWallpaper(dataUrl);
    setRawWallpaper(dataUrl);
    updateSettings({wallpaperId: dataUrl === DEFAULT_WALLPAPER_URL ? null : 'custom'});
  };

  const handleCapturePhoto = async (dataUrl: string) => {
    const photo: GalleryPhoto = {
      id: `photo_${Date.now()}`,
      title: `Foto ${new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date())}`,
      dataUrl,
      createdAt: Date.now(),
      source: 'camera',
    };
    await saveGalleryPhoto(photo);
    setGalleryPhotos((prev) => [prev[0], photo, ...prev.slice(1)]);
  };

  const handleUploadGalleryPhoto = async (dataUrl: string, title: string) => {
    const photo: GalleryPhoto = {
      id: `photo_${Date.now()}`,
      title,
      dataUrl,
      createdAt: Date.now(),
      source: 'upload',
    };
    await saveGalleryPhoto(photo);
    setGalleryPhotos((prev) => [prev[0], photo, ...prev.slice(1)]);
  };

  const handleDeleteGalleryPhoto = async (id: string) => {
    await idbDelete(id);
    setGalleryPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddAudioFile = async (file: File) => {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Gagal membaca file audio'));
      reader.readAsDataURL(file);
    });
    const rec: StoredAudioRecord = {
      id: `audio_${Date.now()}`,
      title: file.name.replace(/\.[^.]+$/, '') || 'Audio Lokal',
      artist: 'Penyimpanan HP',
      durationSec: 0,
      dataUrl,
      createdAt: Date.now(),
    };
    await saveAudioRecord(rec);
    setLocalAudioMap((prev) => ({...prev, [rec.id]: rec}));
    setCurrentTrackId(rec.id);
    setIsPlaying(true);
  };

  const handleNextTrack = () => {
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const next = tracks[(idx + 1) % tracks.length];
    setCurrentTrackId(next.id);
  };

  const handlePrevTrack = () => {
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
    setCurrentTrackId(prev.id);
  };

  const handleAddShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShortcutLabel.trim() || !newShortcutUrl.trim()) return;
    let url = newShortcutUrl.trim();
    if (!/^(https?:|tel:|sms:|mailto:)/i.test(url)) {
      url = `https://${url}`;
    }
    const palette: CustomShortcut['color'][] = ['sky', 'emerald', 'amber', 'violet', 'rose'];
    const sc: CustomShortcut = {
      id: `sc_${Date.now()}`,
      label: newShortcutLabel.trim(),
      url,
      color: palette[shortcuts.length % palette.length],
    };
    setShortcuts((prev) => [...prev, sc]);
    setNewShortcutLabel('');
    setNewShortcutUrl('');
  };

  const handleUnlock = (openApp?: ActiveApp) => {
    setIsLocked(false);
    if (openApp) setActiveApp(openApp);
  };

  const handlePWAInstallClick = () => {
    if (isInstallable) {
      install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  // App Drawer catalog
  const drawerApps: Array<{
    id: string;
    label: string;
    desc: string;
    color: string;
    icon: React.ReactNode;
    action: () => void;
  }> = [
    {
      id: 'prayer',
      label: 'Jadwal Adzan',
      desc: `${settings.city} · Kemenag RI`,
      color: 'bg-emerald-600/25 text-emerald-300',
      icon: <Compass className="h-5 w-5" />,
      action: () => setActiveApp('prayer'),
    },
    {
      id: 'phone',
      label: 'Telepon',
      desc: 'Dialer & kontak keluarga',
      color: 'bg-blue-600/25 text-blue-300',
      icon: <Phone className="h-5 w-5" />,
      action: () => setActiveApp('phone'),
    },
    {
      id: 'sms',
      label: 'Pesan / SMS',
      desc: 'Kirim SMS cepat',
      color: 'bg-cyan-600/25 text-cyan-300',
      icon: <MessageSquare className="h-5 w-5" />,
      action: () => setActiveApp('sms'),
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      desc: 'Chat langsung wa.me',
      color: 'bg-emerald-600/25 text-emerald-300',
      icon: <MessageCircle className="h-5 w-5" />,
      action: () => setActiveApp('whatsapp'),
    },
    {
      id: 'instagram',
      label: 'Instagram',
      desc: 'Feed, reels & pintasan profil',
      color: 'bg-rose-600/25 text-rose-300',
      icon: <Instagram className="h-5 w-5" />,
      action: () => setActiveApp('instagram'),
    },
    {
      id: 'camera',
      label: 'Kamera',
      desc: 'Potret & simpan ke galeri',
      color: 'bg-violet-600/25 text-violet-300',
      icon: <Camera className="h-5 w-5" />,
      action: () => setActiveApp('camera'),
    },
    {
      id: 'gallery',
      label: 'Galeri / Foto',
      desc: `${galleryPhotos.length} foto lokal`,
      color: 'bg-indigo-600/25 text-indigo-300',
      icon: <ImageIcon className="h-5 w-5" />,
      action: () => setActiveApp('gallery'),
    },
    {
      id: 'music',
      label: 'Musik & Audio',
      desc: isPlaying ? `Memutar: ${currentTrack?.title}` : 'MP3 lokal & audio fokus',
      color: 'bg-amber-600/25 text-amber-300',
      icon: <Music className="h-5 w-5" />,
      action: () => setActiveApp('music'),
    },
    {
      id: 'calendar',
      label: 'Kalender & Agenda',
      desc: `${todayAgendaList.length} agenda hari ini`,
      color: 'bg-sky-600/25 text-sky-300',
      icon: <Calendar className="h-5 w-5" />,
      action: () => setActiveApp('calendar'),
    },
    {
      id: 'calculator',
      label: 'Kalkulator',
      desc: 'Hitung cepat harian',
      color: 'bg-amber-600/25 text-amber-200',
      icon: <Calculator className="h-5 w-5" />,
      action: () => setActiveApp('calculator'),
    },
    {
      id: 'timer',
      label: 'Timer & Stopwatch',
      desc: 'Pengingat waktu sederhana',
      color: 'bg-sky-600/25 text-sky-200',
      icon: <Timer className="h-5 w-5" />,
      action: () => setActiveApp('timer'),
    },
    {
      id: 'flashlight',
      label: 'Senter Layar',
      desc: 'Cahaya layar & flash belakang',
      color: 'bg-yellow-500/25 text-yellow-200',
      icon: <Flashlight className="h-5 w-5" />,
      action: () => setActiveApp('flashlight'),
    },
    {
      id: 'settings',
      label: 'Pengaturan',
      desc: 'Mode Ringan, wallpaper & adzan',
      color: 'bg-slate-600/35 text-slate-200',
      icon: <Settings className="h-5 w-5" />,
      action: () => setActiveApp('settings'),
    },
    {
      id: 'apk',
      label: 'Panduan APK GitHub',
      desc: 'Build APK otomatis dengan Actions',
      color: 'bg-amber-500/20 text-amber-200',
      icon: <Smartphone className="h-5 w-5" />,
      action: () => setActiveApp('apk-guide'),
    },
    {
      id: 'lock',
      label: 'Kunci Layar',
      desc: 'Kembali ke Lock Screen',
      color: 'bg-slate-700/45 text-slate-200',
      icon: <Lock className="h-5 w-5" />,
      action: () => setIsLocked(true),
    },
  ];

  const filteredDrawer = drawerApps.filter(
    (app) =>
      app.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const shortDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now);

  // Launcher phone screen content (used fullscreen on mobile/APK and inside clean desktop canvas)
  const phoneContent = (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden bg-[#070c17] text-slate-100 ${
        settings.liteMode ? 'lite-mode' : ''
      }`}
    >
      {isLocked ? (
        <LockScreen
          now={now}
          wallpaperSrc={displayWallpaper}
          isCutout={isCutoutReady}
          depthEffect={settings.depthEffect}
          liteMode={settings.liteMode}
          clockAccent={settings.clockAccent}
          nextPrayer={nextPrayer}
          city={settings.city}
          todayAgenda={nextAgenda}
          isOnline={isOnline}
          onUnlock={handleUnlock}
        />
      ) : (
        <div
          className="relative flex h-full w-full flex-col overflow-hidden"
          onTouchStart={(e) => {
            tabTouchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (tabTouchX.current === null) return;
            const dx = e.changedTouches[0].clientX - tabTouchX.current;
            if (dx < -70) setHomeTab('drawer');
            if (dx > 70) setHomeTab('home');
            tabTouchX.current = null;
          }}
        >
          {/* Ambient dark futuristic home backdrop */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 18% 8%, rgba(56, 189, 248, 0.16) 0%, transparent 45%), radial-gradient(circle at 86% 24%, rgba(16, 185, 129, 0.14) 0%, transparent 42%), radial-gradient(circle at 50% 92%, rgba(245, 158, 11, 0.1) 0%, transparent 46%), linear-gradient(180deg, #060b16 0%, #0a1324 55%, #070d1a 100%)',
            }}
          />

          {/* Compact top bar */}
          <header className="relative z-10 flex shrink-0 items-center justify-between px-4 pt-safe pb-2">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-clock text-3xl font-semibold leading-none tracking-tight text-white tabular-nums">
                  {hh}:{mm}
                </span>
                <span className="truncate text-xs font-medium text-slate-300">{shortDate}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => updateSettings({liteMode: !settings.liteMode})}
                className={`min-h-[36px] rounded-xl px-2.5 text-[11px] font-semibold transition ${
                  settings.liteMode
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                    : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
                }`}
              >
                {settings.liteMode ? 'Lite ON' : 'Lite'}
              </button>
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                aria-label="Kunci layar"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-slate-200 hover:bg-white/10 active:scale-95"
              >
                <Lock className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Segmented Page Switcher: Beranda / Aplikasi */}
          <div className="relative z-10 px-4 pb-2">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
              <button
                type="button"
                onClick={() => setHomeTab('home')}
                className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
                  homeTab === 'home'
                    ? 'bg-sky-500/25 text-white ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                Beranda
              </button>
              <button
                type="button"
                onClick={() => setHomeTab('drawer')}
                className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
                  homeTab === 'drawer'
                    ? 'bg-sky-500/25 text-white ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" />
                Semua Aplikasi
              </button>
            </div>
          </div>

          {/* Offline status hint (only when offline) */}
          {!isOnline && (
            <div className="relative z-10 mx-4 mb-2 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-1.5 text-[11px] font-medium text-amber-100">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              Mode offline · Menggunakan cache lokal
            </div>
          )}

          {/* Main scrollable launcher body */}
          <main className="no-scrollbar relative z-10 flex-1 overflow-y-auto px-4 pb-24">
            {homeTab === 'home' ? (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {/* 1. Wide Prayer Schedule Live Tile (replaces weather) */}
                <PrayerWidgetTile
                  schedule={prayerSchedule}
                  nextPrayer={nextPrayer}
                  isRefreshing={isRefreshingPrayer}
                  onRefresh={() => loadPrayer(true)}
                  onOpenDetail={() => setActiveApp('prayer')}
                />

                {/* 2. Phone & SMS */}
                <button
                  type="button"
                  onClick={() => setActiveApp('phone')}
                  className="tile-accent-surface tile-press flex min-h-[104px] flex-col justify-between rounded-2xl border border-blue-400/30 bg-gradient-to-br from-blue-600/85 to-indigo-700/85 p-3.5 text-left shadow-lg shadow-blue-950/30"
                >
                  <div className="flex items-start justify-between">
                    <Phone className="h-6 w-6 text-white" />
                    <span className="font-mono text-xs font-semibold text-blue-100 tabular-nums">
                      {contacts.length}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Telepon</p>
                    <p className="truncate text-[11px] text-blue-100/85">Dialer & keluarga</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveApp('sms')}
                  className="tile-accent-surface tile-press flex min-h-[104px] flex-col justify-between rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-600/85 to-sky-700/85 p-3.5 text-left shadow-lg shadow-cyan-950/30"
                >
                  <MessageSquare className="h-6 w-6 text-white" />
                  <div>
                    <p className="text-sm font-bold text-white">Pesan / SMS</p>
                    <p className="truncate text-[11px] text-cyan-100/85">Kirim SMS cepat</p>
                  </div>
                </button>

                {/* 3. WhatsApp & Instagram (replacing Catatan!) */}
                <button
                  type="button"
                  onClick={() => setActiveApp('whatsapp')}
                  className="tile-accent-surface tile-press flex min-h-[108px] flex-col justify-between rounded-2xl border border-emerald-300/35 bg-gradient-to-br from-emerald-600/90 to-green-700/85 p-3.5 text-left shadow-lg shadow-emerald-950/30"
                >
                  <div className="flex items-start justify-between">
                    <MessageCircle className="h-6 w-6 text-white" />
                    <ExternalLink className="h-3.5 w-3.5 text-emerald-100/75" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">WhatsApp</p>
                    <p className="truncate text-[11px] text-emerald-100/85">Chat langsung</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveApp('instagram')}
                  className="tile-accent-surface tile-press flex min-h-[108px] flex-col justify-between rounded-2xl border border-rose-300/35 bg-gradient-to-br from-amber-500/85 via-rose-500/90 to-fuchsia-700/85 p-3.5 text-left shadow-lg shadow-rose-950/30"
                >
                  <div className="flex items-start justify-between">
                    <Instagram className="h-6 w-6 text-white" />
                    <ExternalLink className="h-3.5 w-3.5 text-rose-100/75" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Instagram</p>
                    <p className="truncate text-[11px] text-rose-100/90">
                      {settings.instagramHandle
                        ? `@${settings.instagramHandle.replace(/^@/, '')}`
                        : 'Feed & profil'}
                    </p>
                  </div>
                </button>

                {/* 4. Camera & Gallery live photo tile */}
                <button
                  type="button"
                  onClick={() => setActiveApp('camera')}
                  className="tile-accent-surface tile-press flex min-h-[112px] flex-col justify-between rounded-2xl border border-violet-400/30 bg-gradient-to-br from-violet-600/85 to-purple-800/85 p-3.5 text-left shadow-lg shadow-violet-950/30"
                >
                  <Camera className="h-6 w-6 text-white" />
                  <div>
                    <p className="text-sm font-bold text-white">Kamera</p>
                    <p className="truncate text-[11px] text-violet-100/85">Foto langsung</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveApp('gallery')}
                  className="tile-accent-surface tile-press relative flex min-h-[112px] flex-col justify-end overflow-hidden rounded-2xl border border-slate-400/25 p-3.5 text-left"
                >
                  <img
                    src={galleryPhotos[0]?.dataUrl || DEFAULT_WALLPAPER_URL}
                    alt="Pratinjau Galeri"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                  <div className="relative z-10">
                    <p className="text-sm font-bold text-white">Galeri</p>
                    <p className="text-[11px] text-slate-200">{galleryPhotos.length} foto lokal</p>
                  </div>
                </button>

                {/* 5. Wide Music Live Tile with inline play/pause */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveApp('music')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveApp('music');
                    }
                  }}
                  className="tile-accent-surface tile-press col-span-2 flex min-h-[82px] cursor-pointer items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#2e1b0a] via-[#271810] to-[#1a1426] p-3.5 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/25 text-amber-300">
                      <Music className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {currentTrack?.title || 'Musik & Audio'}
                      </p>
                      <p className="truncate text-xs text-amber-100/80">
                        {isPlaying ? 'Sedang diputar' : 'Ketuk untuk putar'} · {currentTrack?.artist}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPlaying((p) => !p);
                    }}
                    aria-label={isPlaying ? 'Jeda musik' : 'Putar musik'}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 active:scale-95"
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5" />
                    ) : (
                      <Play className="h-5 w-5 translate-x-0.5" />
                    )}
                  </button>
                </div>

                {/* 6. Calendar / Agenda & Settings */}
                <button
                  type="button"
                  onClick={() => setActiveApp('calendar')}
                  className="tile-glass tile-press flex min-h-[104px] flex-col justify-between rounded-2xl p-3.5 text-left"
                >
                  <div className="flex items-start justify-between">
                    <Calendar className="h-5 w-5 text-sky-300" />
                    <span className="font-clock text-2xl font-semibold leading-none text-white tabular-nums">
                      {now.getDate()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Kalender</p>
                    <p className="truncate text-[11px] text-slate-300">
                      {nextAgenda ? `${nextAgenda.time} · ${nextAgenda.title}` : 'Belum ada agenda'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveApp('settings')}
                  className="tile-glass tile-press flex min-h-[104px] flex-col justify-between rounded-2xl p-3.5 text-left"
                >
                  <div className="flex items-start justify-between">
                    <Settings className="h-5 w-5 text-slate-200" />
                    <Sliders className="h-4 w-4 text-sky-300" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Pengaturan</p>
                    <p className="truncate text-[11px] text-slate-300">
                      {settings.liteMode ? 'Mode Ringan aktif' : 'Wallpaper & adzan'}
                    </p>
                  </div>
                </button>

                {/* User pinned custom shortcuts */}
                {shortcuts.map((sc) => (
                  <div key={sc.id} className="relative">
                    <a
                      href={sc.url}
                      target={sc.url.startsWith('http') ? '_blank' : undefined}
                      rel={sc.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className={`tile-press flex min-h-[78px] flex-col justify-between rounded-2xl border bg-gradient-to-br p-3 text-left ${SHORTCUT_COLORS[sc.color]}`}
                    >
                      <ExternalLink className="h-4 w-4 text-white/90" />
                      <p className="truncate text-xs font-bold text-white">{sc.label}</p>
                    </a>
                    <button
                      type="button"
                      onClick={() => setShortcuts((prev) => prev.filter((item) => item.id !== sc.id))}
                      aria-label={`Hapus pintasan ${sc.label}`}
                      className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/35 text-white/80 hover:bg-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              /* APP DRAWER & QUICK SEARCH */
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-3.5">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari aplikasi atau utilitas..."
                    className="h-11 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                  />
                </div>

                <div className="space-y-1.5">
                  {filteredDrawer.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={app.action}
                      className="tile-glass tile-press flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left"
                    >
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${app.color}`}>
                        {app.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{app.label}</p>
                        <p className="truncate text-xs text-slate-400">{app.desc}</p>
                      </div>
                    </button>
                  ))}
                  {filteredDrawer.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">
                      Tidak ada aplikasi yang cocok dengan “{searchQuery}”.
                    </p>
                  )}
                </div>

                {/* Add custom shortcut to Home */}
                <form
                  onSubmit={handleAddShortcut}
                  className="mt-4 space-y-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5"
                >
                  <p className="text-xs font-semibold text-sky-300">Sematkan pintasan ke Beranda</p>
                  <input
                    type="text"
                    value={newShortcutLabel}
                    onChange={(e) => setNewShortcutLabel(e.target.value)}
                    placeholder="Nama (mis. Tokopedia / Maps)"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={newShortcutUrl}
                    onChange={(e) => setNewShortcutUrl(e.target.value)}
                    placeholder="URL atau tel:0812..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah ke Beranda
                  </button>
                </form>
              </div>
            )}
          </main>

          {/* Floating iOS-style Thumb Dock */}
          <nav
            aria-label="Dock cepat"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-safe"
          >
            <div className="dock-glass pointer-events-auto grid w-full max-w-sm grid-cols-4 gap-2 rounded-3xl p-2 shadow-xl shadow-black/40">
              <button
                type="button"
                onClick={() => setActiveApp('phone')}
                aria-label="Telepon"
                className="tile-press flex h-12 flex-col items-center justify-center rounded-2xl bg-blue-600/25 text-blue-300 hover:bg-blue-600/35"
              >
                <Phone className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveApp('whatsapp')}
                aria-label="WhatsApp"
                className="tile-press flex h-12 flex-col items-center justify-center rounded-2xl bg-emerald-600/25 text-emerald-300 hover:bg-emerald-600/35"
              >
                <MessageCircle className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveApp('camera')}
                aria-label="Kamera"
                className="tile-press flex h-12 flex-col items-center justify-center rounded-2xl bg-violet-600/25 text-violet-300 hover:bg-violet-600/35"
              >
                <Camera className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveApp('settings')}
                aria-label="Pengaturan"
                className="tile-press flex h-12 flex-col items-center justify-center rounded-2xl bg-slate-700/45 text-slate-100 hover:bg-slate-700/65"
              >
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Hidden audio element for local uploaded audio tracks */}
      <audio ref={audioElRef} onEnded={handleNextTrack} className="hidden" />

      {/* Active App Modals */}
      {activeApp === 'prayer' && (
        <PrayerDetailModal
          schedule={prayerSchedule}
          nextPrayer={nextPrayer}
          methodId={settings.prayerMethod}
          isRefreshing={isRefreshingPrayer}
          onRefresh={() => loadPrayer(true)}
          onOpenSettings={() => setActiveApp('settings')}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'phone' && (
        <PhoneModal
          contacts={contacts}
          onAddContact={(c) => setContacts((prev) => [...prev, {...c, id: `c_${Date.now()}`}])}
          onDeleteContact={(id) => setContacts((prev) => prev.filter((c) => c.id !== id))}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'sms' && <SmsModal contacts={contacts} onClose={() => setActiveApp(null)} />}
      {activeApp === 'whatsapp' && (
        <WhatsAppModal
          contacts={contacts}
          defaultNumber={settings.whatsappDefaultNumber}
          onSaveDefault={(num) => updateSettings({whatsappDefaultNumber: num})}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'instagram' && (
        <InstagramModal
          handle={settings.instagramHandle}
          onSaveHandle={(handle) => updateSettings({instagramHandle: handle})}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'camera' && (
        <CameraModal onCapturePhoto={handleCapturePhoto} onClose={() => setActiveApp(null)} />
      )}
      {activeApp === 'gallery' && (
        <GalleryModal
          photos={galleryPhotos}
          onUploadPhoto={handleUploadGalleryPhoto}
          onDeletePhoto={handleDeleteGalleryPhoto}
          onSetWallpaper={handleSetWallpaperFromGallery}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'music' && (
        <MusicModal
          tracks={tracks}
          localAudioMap={localAudioMap}
          currentTrackId={currentTrackId}
          isPlaying={isPlaying}
          volume={volume}
          onSelectTrack={(id) => {
            setCurrentTrackId(id);
            setIsPlaying(true);
          }}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onNext={handleNextTrack}
          onPrev={handlePrevTrack}
          onChangeVolume={setVolume}
          onAddAudioFile={handleAddAudioFile}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'calendar' && (
        <CalendarModal
          items={agenda}
          onAdd={(item) => setAgenda((prev) => [...prev, {...item, id: `a_${Date.now()}`, done: false}])}
          onToggle={(id) =>
            setAgenda((prev) => prev.map((a) => (a.id === id ? {...a, done: !a.done} : a)))
          }
          onDelete={(id) => setAgenda((prev) => prev.filter((a) => a.id !== id))}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'calculator' && <CalculatorModal onClose={() => setActiveApp(null)} />}
      {activeApp === 'timer' && <TimerModal onClose={() => setActiveApp(null)} />}
      {activeApp === 'flashlight' && <FlashlightModal onClose={() => setActiveApp(null)} />}
      {activeApp === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          onUploadWallpaper={handleUploadWallpaper}
          onResetWallpaper={handleResetWallpaper}
          onOpenApkGuide={() => setActiveApp('apk-guide')}
          canInstallPWA={isInstallable || isIOS}
          isPWAInstalled={isInstalled}
          onInstallPWA={handlePWAInstallClick}
          onClose={() => setActiveApp(null)}
        />
      )}
      {activeApp === 'apk-guide' && <ApkGuideModal onClose={() => setActiveApp(null)} />}

      {/* iOS Safari install guide sheet */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-5">
          <div className="w-full max-w-xs rounded-3xl border border-slate-700 bg-slate-900 p-5 text-slate-200">
            <h3 className="text-base font-bold text-white">Pasang di iPhone / iPad</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              1. Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.
              <br />
              2. Pilih <strong>Tambahkan ke Layar Utama</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 h-11 w-full rounded-xl bg-sky-600 text-xs font-semibold text-white"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-[100dvh] w-full bg-[#050914] text-slate-100">
      {/* Mobile / Tablet Portrait / APK WebView: Pure 100% fullscreen launcher */}
      <div className="h-[100dvh] w-full lg:hidden">{phoneContent}</div>

      {/* Desktop Presentation (>= lg): Balanced full-viewport workspace with live launcher + quick controls */}
      <div
        className="hidden min-h-screen w-full items-center justify-center gap-12 px-10 py-8 lg:flex"
        style={{
          background:
            'radial-gradient(circle at 18% 20%, rgba(56, 189, 248, 0.14) 0%, transparent 40%), radial-gradient(circle at 82% 70%, rgba(16, 185, 129, 0.12) 0%, transparent 42%), linear-gradient(155deg, #050914 0%, #091224 55%, #050811 100%)',
        }}
      >
        {/* Left Companion Overview Panel */}
        <aside className="flex w-full max-w-md flex-col gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              AetherOS Hybrid Launcher
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Perpaduan Lock Screen kedalaman ala iOS dan Live Tiles modular Windows Phone yang
              dioptimalkan agar ringan di itel City 100 (RAM 4 GB), lengkap dengan jadwal adzan{' '}
              {settings.city} dan siap diproses di GitHub menjadi APK.
            </p>
          </div>

          {/* Live prayer mini table */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900/65 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">
                Jadwal Adzan {settings.city}
              </span>
              {nextPrayer && (
                <span className="font-mono text-xs text-sky-200 tabular-nums">
                  {nextPrayer.label} -{nextPrayer.countdownText}
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {PRAYER_LIST_META.map((item) => {
                const isNext = nextPrayer?.key === item.key;
                return (
                  <div
                    key={item.key}
                    className={`rounded-xl p-2 text-center ${
                      isNext ? 'bg-emerald-500/20 ring-1 ring-emerald-400/40' : 'bg-white/[0.04]'
                    }`}
                  >
                    <p className="text-[10px] text-slate-300">{item.label}</p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                      {prayerSchedule?.timings[item.key] || '--:--'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive preview controls */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setIsLocked((l) => !l)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white hover:bg-sky-500 whitespace-nowrap shrink-0"
            >
              <Lock className="h-4 w-4" />
              {isLocked ? 'Buka ke Home' : 'Lihat Lock Screen'}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({liteMode: !settings.liteMode})}
              className={`min-h-[44px] rounded-xl border px-4 text-xs font-semibold whitespace-nowrap shrink-0 ${
                settings.liteMode
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              Mode Ringan: {settings.liteMode ? 'Aktif' : 'Nonaktif'}
            </button>
            <button
              type="button"
              onClick={() => setActiveApp('apk-guide')}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
            >
              <Smartphone className="h-4 w-4" />
              Panduan APK GitHub
            </button>
            {(isInstallable || isIOS) && !isInstalled && (
              <button
                type="button"
                onClick={handlePWAInstallClick}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-600/20 px-4 text-xs font-semibold text-emerald-100 hover:bg-emerald-600/30 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                Pasang PWA
              </button>
            )}
          </div>
        </aside>

        {/* Right Interactive Phone Frame (9:20 ratio like itel City 100) */}
        <div className="relative h-[min(88vh,820px)] w-[min(400px,42vh)] min-w-[340px] overflow-hidden rounded-[40px] border-[8px] border-slate-800 bg-[#070c17] shadow-2xl shadow-black/70 ring-1 ring-white/10">
          {phoneContent}
        </div>
      </div>
    </div>
  );
}
